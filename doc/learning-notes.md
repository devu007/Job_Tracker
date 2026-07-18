# Learning Notes

Design decisions and concepts behind the Job Application Tracking System, written up phase by phase for learning. Each phase adds a new section; earlier notes stay as-is so we can see how the thinking evolved.

---

## Phase 1 — Setup, Registration, JWT Auth

### Why use JWT instead of sessions?

A **session** keeps auth state on the *server*: the server stores a session record (in memory, Redis, or a DB) and hands the browser a session-id cookie. Every request, the server looks that id up.

A **JWT** (JSON Web Token) keeps auth state in the *token itself*: it's a signed blob containing claims (e.g. the subject/email + expiry). The server only has to verify the signature — it stores nothing.

Why JWT fits this project:

- **Stateless / scales horizontally.** No server-side session store to share between instances. Our `SecurityConfig` literally sets `SessionCreationPolicy.STATELESS` — the server keeps zero session state.
- **Clean SPA + API split.** The Next.js frontend and Spring Boot API are separate origins. The browser just attaches `Authorization: Bearer <token>` (see `apiFetch` in `frontend/src/lib/api.ts`), and any request can be authenticated on its own.
- **Self-contained.** The token carries who you are; `JwtService.extractUsername` reads the subject straight out of the verified token — no DB hit just to know the user's identity.

Trade-offs to stay aware of:

- **Hard to revoke early.** A session can be deleted server-side instantly; a JWT is valid until it expires. We mitigate this with a short-ish expiry (`app.jwt.expiration-ms`). Real logout is client-side (we just clear the token — see `clearToken`).
- **Must protect the secret.** The signing key (`app.jwt.secret`) is what makes tokens trustworthy. Leaking it = anyone can mint valid tokens.
- **Don't put secrets in the payload.** JWT claims are signed, not encrypted — anyone can Base64-decode and read them.

> In this project: `JwtService` signs with HMAC-SHA (`Keys.hmacShaKeyFor`), `JwtAuthenticationFilter` reads the `Bearer` header on each request and populates the `SecurityContext`.

### Why DTOs instead of exposing entities?

A **DTO** (Data Transfer Object) is a purpose-built shape for crossing a boundary (API in/out). An **entity** (`User`) is the object mapped to a database table. We deliberately never return `User` from a controller — we map to `UserResponse` first.

Reasons:

- **Security — don't leak sensitive fields.** `User` has `passwordHash`. If we serialized the entity directly, the hash could end up in a JSON response. `UserResponse` simply doesn't include it (`UserResponse.from(user)` copies only id, email, fullName, role, createdAt).
- **Decoupling API from schema.** We can rename a DB column or restructure the table without breaking the API contract, and vice-versa. The two evolve independently.
- **Input validation & intent.** Request DTOs (`RegisterRequest`, `LoginRequest`) describe exactly what the client is *allowed* to send. A client can't sneak in `role: ADMIN` or set `id` — those fields aren't on the request DTO.
- **Avoids lazy-loading / serialization traps.** Serializing JPA entities directly can trigger lazy relationships or infinite loops. DTOs are plain data, so serialization is predictable.

> In this project: `RegisterRequest`/`LoginRequest` (inbound), `UserResponse`/`AuthResponse` (outbound). All are Java `record`s — immutable and concise.

### Why constructor injection over field injection?

Field injection uses `@Autowired` on a field. Constructor injection passes dependencies as constructor arguments (what every service here does, e.g. `AuthService(UserRepository, PasswordEncoder, JwtService, AuthenticationManager)`).

Why constructor injection:

- **`final` = truly immutable dependencies.** Fields can be `final` and are guaranteed set once the object exists. No accidental reassignment.
- **No half-built objects.** The object can't be constructed without its required dependencies, so there's no window where a dependency is still `null`.
- **Testability without a Spring context.** In `AuthServiceTest` we can just `new AuthService(mockRepo, mockEncoder, ...)` and pass mocks — no reflection, no container needed. Field injection forces reflection or a running context to inject mocks.
- **Surfaces design smells.** A constructor with 8 parameters screams "this class does too much." Field injection hides that pain, letting classes silently accumulate dependencies.

> Note: with a single constructor, Spring auto-wires it — no `@Autowired` annotation needed, which is why you don't see it in our services.

### Why PostgreSQL over MongoDB?

- **The data is relational.** Users, and soon applications → interviews → offers → resume versions, are entities with clear relationships and foreign keys. A relational DB models this naturally; in MongoDB we'd hand-manage references or over-nest documents.
- **ACID transactions & integrity.** Registration must be atomic and enforce a unique email. Postgres gives real transactions (`@Transactional`) and DB-level constraints (`unique` on email). We lean on both.
- **Strong schema + migrations.** The roadmap adds structured features every phase. A defined schema with **Flyway** migrations (`V1__create_users.sql`) keeps changes versioned and reviewable — a big plus for a learning project meant to grow deliberately.
- **Querying/reporting.** Later phases need filtering, sorting, and search (e.g. "applications by company"). SQL and joins are a great fit.

MongoDB shines for schema-less, document-heavy, or massive-write-scale workloads — not the shape of this app. (Postgres also does JSON columns if we ever need document-style flexibility.)

### Where each design pattern is used (Phase 1)

| Pattern | Where | What it does |
| --- | --- | --- |
| **Builder** | `User.builder()...build()` (Lombok `@Builder`) in `AuthService.register` | Readable, named construction of a `User` without a giant constructor call. |
| **Dependency Injection** | Every `@Service`/`@Component`/`@Configuration` constructor | Spring supplies collaborators; classes don't `new` their own dependencies. |
| **Factory method** | `UserResponse.from(user)`, `AuthResponse.of(...)`, `ApiError.of(...)` | Static creators encapsulate how a DTO is assembled from a source object. |
| **Strategy** | `PasswordEncoder` (interface) → `BCryptPasswordEncoder` (impl) as a `@Bean` | Hashing algorithm is swappable behind an interface; callers depend on the abstraction. |
| **Repository** | `UserRepository extends JpaRepository` | Abstracts persistence; we call `save`/`findByEmail` and Spring Data generates the impl. |
| **Adapter** | `AppUserDetails` / `CustomUserDetailsService` | Adapts our `User` entity to Spring Security's `UserDetails` contract. |
| **Chain of Responsibility** | `JwtAuthenticationFilter` in the servlet filter chain (`OncePerRequestFilter`) | Each filter handles its bit then calls `filterChain.doFilter(...)` to pass control on. |
| **Facade** | `AuthService` | Hides the multi-step register/login flow (validate → encode → save → issue token) behind two simple methods for the controller. |
| **Singleton** | All Spring beans (default scope) | One shared instance per bean managed by the container. |

---

## Phase 2 — Job Application CRUD + Search

Added a per-user job application feature: full CRUD plus company search, status filtering, pagination and sorting. New package `com.jobtracker.application`, migration `V2__create_applications.sql`, and the `/applications` frontend pages.

### Why build the search with JPA Specifications instead of one big query?

The first attempt used a single JPQL query with the common "optional filter" pattern:

```java
"AND (:company IS NULL OR LOWER(a.company) LIKE LOWER(CONCAT('%', :company, '%'))) " +
"AND (:status IS NULL OR a.status = :status)"
```

Opening the Applications tab (no filters) sends both parameters as `null` and it blew up with a **500**: PostgreSQL `could not determine data type of parameter`. Reason: `:company` is used inside `CONCAT(...)` (whose args are "any" type) *and* in `:company IS NULL` — so Postgres has no anchor to infer the parameter's SQL type, and refuses to prepare the statement.

The fix was to build the query dynamically with the **Specification pattern** (`ApplicationSpecifications` + `JpaSpecificationExecutor`): we only add a predicate for filters that are actually present, so a `null` filter is simply *not part of the SQL*.

- No fragile `:param IS NULL` binds, so no untyped-parameter errors.
- Composable and type-safe: `Specification.where(ownedBy(id)).and(companyContains(x)).and(hasStatus(s))`.
- Reads like the business rule it encodes.

> Lesson: "optional filter via `:x IS NULL OR ...`" is a classic trap on Postgres. Prefer dynamic predicates (Specifications / Criteria) when filters are optional.

### Why a custom `PageResponse<T>` instead of returning Spring Data's `Page`?

Serializing a raw `Page` to JSON works but Spring Boot warns it's an unstable contract (its JSON shape can change between versions), and it leaks internals (`pageable`, `sort`, etc.) the client doesn't need. `PageResponse` is a small `record` exposing exactly `content, page, size, totalElements, totalPages, last` — a stable, intentional API shape. Same DTO philosophy as Phase 1: never leak framework/entity internals across the boundary.

### How is per-user ownership enforced (and why return 404, not 403)?

Every read/update/delete goes through `requireOwned(owner, id)`, which uses `findByIdAndUserId(...)` and throws `NotFoundException` when there's no match. The current user comes from the JWT via `@AuthenticationPrincipal AppUserDetails` — the client can never pass someone else's user id.

We return **404 Not Found** (not 403 Forbidden) when a row belongs to another user. A 403 would confirm "this id exists, you just can't see it" — an information leak. 404 reveals nothing about other users' data.

### Why test the controller with standalone MockMvc instead of `@WebMvcTest`?

`@WebMvcTest(ApplicationController.class)` failed to start: the web slice picks up the `JwtAuthenticationFilter` bean (a servlet `Filter`), which needs `JwtService` — not present in the slice — so the context wouldn't load. Our controller also uses `@AuthenticationPrincipal`, which needs Spring Security's argument resolver.

`ApplicationControllerTest` instead uses `MockMvcBuilders.standaloneSetup(...)` and wires only what it needs: the `GlobalExceptionHandler` advice, an `AuthenticationPrincipalArgumentResolver` (with a principal placed in the `SecurityContextHolder`), a `PageableHandlerMethodArgumentResolver`, and a Jackson converter configured for Java time. It's self-contained, fast, and avoids booting security infrastructure just to test controller logic.

### Frontend lesson: undefined theme tokens render transparent

The shadcn `Select` dropdown was see-through because it used `bg-popover`, but `popover` was never defined — neither as a Tailwind color nor as a `--popover` CSS variable. `bg-popover` therefore produced an invalid color (transparent). Fix: define the color in `tailwind.config.ts` and the `--popover` / `--popover-foreground` variables in `globals.css` (light + dark). Takeaway: a Tailwind utility that maps to a missing CSS variable fails silently to transparent — define every design token you reference. (Note: editing `tailwind.config.ts` may require restarting `npm run dev` to take effect.)

### Where each design pattern is used (Phase 2 additions)

| Pattern | Where | What it does |
| --- | --- | --- |
| **Specification** | `ApplicationSpecifications` (`ownedBy`, `companyContains`, `hasStatus`) + `JpaSpecificationExecutor` | Encapsulates each filter as a composable predicate; builds the query from only the filters present. |
| **Builder** | `Application.builder()...build()` in `ApplicationService.create` | Named, readable construction of the entity. |
| **Factory method** | `ApplicationResponse.from(...)`, `PageResponse.from(page, mapper)` | Static creators map entity/`Page` into DTOs. |
| **Facade** | `ApplicationService` | Hides ownership checks + mapping behind simple `create/get/list/update/delete`. |
| **Repository** | `ApplicationRepository` | Persistence abstraction; Spring Data implements `findByIdAndUserId` and the `Specification` query. |
| **Strategy** (frontend) | `apiFetch` wrappers in `src/lib/applications.ts` | Centralizes how each CRUD call is made (auth header, method, error mapping). |

---

## Phase 3 — Interview Management

Added per-application interview tracking: full CRUD for interview rounds, nested under applications. New package `com.jobtracker.interview`, migration `V3__create_interviews.sql`, and the `/applications/[id]/interviews` frontend pages.

### Why nest interviews under applications instead of making them a top-level resource?

Interviews belong to a specific job application — they have no meaning outside of one. Making them a nested resource (`/api/applications/{appId}/interviews`) naturally expresses this relationship. Ownership is enforced transitively: every interview operation first calls `requireOwnedApplication(owner, applicationId)` which verifies the application belongs to the current user via the existing `findByIdAndUserId(...)`. The interview itself only needs to belong to the right application (`findByIdAndApplicationId`), not carry a separate user FK.

Benefits:
- **URL encodes the hierarchy.** The client always knows which application context it's operating in — no risk of accidentally mixing interviews across applications.
- **Ownership check is simpler.** One `requireOwnedApplication` call gates every operation. No separate user FK or spec needed on the interview table.
- **Consistent with RESTful design.** Sub-resources model the "has-many" relationship naturally.

Trade-off: the URL is longer, and if we ever want "all my interviews across all applications" (e.g. a calendar view), we'd need a separate endpoint or query. For now, the list per application is the natural view.

### Why return a list instead of a paginated Page for interviews?

Applications can have many entries across all companies, so pagination is essential — Phase 2 returns `PageResponse<ApplicationResponse>`. But a single application will rarely have more than ~10 interview rounds. Returning a plain `List<InterviewResponse>` keeps the API simpler and the frontend lighter (no pagination state to manage). If an application somehow accumulates dozens of rounds, we can add pagination later without breaking the existing contract (just wrap in `PageResponse`).

### Why three separate enums (InterviewType, InterviewStatus, InterviewMode) instead of strings?

Each enum represents a closed set of valid values:
- **`InterviewType`**: PHONE_SCREEN, TECHNICAL, BEHAVIORAL, SYSTEM_DESIGN, HR, CULTURE_FIT, FINAL, OTHER — covers standard interview categories.
- **`InterviewStatus`**: SCHEDULED, COMPLETED, CANCELLED, NO_SHOW — lifecycle states of a single round.
- **`InterviewMode`**: ONSITE, REMOTE, PHONE — how the interview is conducted.

Using enums gives compile-time safety on the backend, automatic 400 errors for invalid values (Jackson rejects unknown enum constants), and maps cleanly to TypeScript union types on the frontend. The `mode` field is nullable because some interviews may not have a mode specified yet.

### How does the form handle the nullable `mode` field?

shadcn's `<Select>` doesn't support `null` or empty values natively — selecting nothing isn't possible once a value is set. We use a `NONE_VALUE` sentinel (`"__NONE__"`) as a "Not specified" option. On form submission, the sentinel is mapped back to `null` before sending to the API. The same pattern applies when loading defaults for edit: a `null` mode from the API becomes `"__NONE__"` in form state, and is mapped back to `null` on submit.

### How does `scheduledAt` handle time zones?

The backend stores `scheduledAt` as an `Instant` (UTC) in a `TIMESTAMPTZ` column. The frontend form uses `<input type="datetime-local">`, which gives a local-time string (no timezone info). On submit, the form converts it with `new Date(localString).toISOString()`, which produces a UTC ISO string based on the browser's timezone. On edit, `toLocalDatetime(isoString)` converts the UTC `Instant` back to a local `YYYY-MM-DDTHH:mm` string for the input. This means the user always sees times in their local timezone, and the backend stores UTC.

### Where each design pattern is used (Phase 3 additions)

| Pattern | Where | What it does |
| --- | --- | --- |
| **Nested resource** | `InterviewController` at `/api/applications/{appId}/interviews` | Models the parent-child relationship; URL encodes ownership context. |
| **Transitive ownership** | `InterviewService.requireOwnedApplication(...)` | Reuses the application ownership check to gate all interview operations. |
| **Builder** | `Interview.builder()...build()` in `InterviewService.create` | Named, readable construction of the entity. |
| **Factory method** | `InterviewResponse.from(interview)` | Static creator maps entity into DTO, including `application.getId()`. |
| **Repository** | `InterviewRepository` | Persistence abstraction; `findByIdAndApplicationId`, `findByApplicationIdOrderByRoundNumberAsc`. |
| **Facade** | `InterviewService` | Hides ownership + mapping behind simple `create/get/list/update/delete`. |
| **Sentinel value** (frontend) | `NONE_VALUE` in `interview-form.tsx` | Works around Select component's inability to represent `null`; mapped back to `null` on submit. |

---

<!--
TEMPLATE FOR FUTURE PHASES — copy this block when we finish a phase.

## Phase N — <name>

### <Question from that phase>

<short answer, referencing real files/classes>

### Where each design pattern is used (Phase N additions)

| Pattern | Where | What it does |
| --- | --- | --- |
|  |  |  |
-->
