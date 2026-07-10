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
