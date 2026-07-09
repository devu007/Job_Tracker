# Job Application Tracking System

A full-stack app to track job applications, referrals, interviews, offers, resume versions, and recruiter follow-ups.

Built in phases. **Phase 1 (current): working application with user registration + JWT auth.**

## Tech stack

| Layer     | Technology                                             |
| --------- | ------------------------------------------------------ |
| Frontend  | Next.js (App Router), TypeScript, Tailwind, shadcn/ui  |
| Backend   | Spring Boot 3, Java 21, Spring Security + JWT, Maven    |
| Database  | PostgreSQL 16 (via Docker), Flyway migrations           |
| Testing   | JUnit 5 + Mockito (backend)                             |

## Repository layout

```
Project/
  backend/            Spring Boot API (Maven, Java 21)
  frontend/           Next.js + TypeScript + shadcn
  docker-compose.yml  PostgreSQL (+ optional pgAdmin)
```

## Prerequisites

- Java 21 and Maven 3.9+
- Node.js 20+ (LTS) and npm
- Docker Desktop (for PostgreSQL)

## Getting started

### 1. Start the database

```bash
docker compose up -d postgres
```

(Optional) start pgAdmin too:

```bash
docker compose --profile tools up -d
```

### 2. Run the backend (port 8080)

```bash
cd backend
mvn spring-boot:run
```

The backend reads config from `backend/src/main/resources/application.yml`. Defaults match the docker-compose Postgres. Override with env vars if needed:

- `DB_URL` (default `jdbc:postgresql://localhost:5432/jobtracker`)
- `DB_USERNAME` / `DB_PASSWORD` (default `jobtracker` / `jobtracker`)
- `JWT_SECRET` (default dev secret; **set your own in any shared/prod env**)
- `JWT_EXPIRATION_MS` (default `86400000` = 24h)

### 3. Run the frontend (port 3000)

```bash
cd frontend
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` (default `http://localhost:8080`).

## API (Phase 1)

| Method | Path                 | Auth | Description                     |
| ------ | -------------------- | ---- | ------------------------------- |
| POST   | `/api/auth/register` | No   | Register a new user, returns JWT |
| POST   | `/api/auth/login`    | No   | Log in, returns JWT              |
| GET    | `/api/users/me`      | JWT  | Current user profile            |

## Testing

```bash
cd backend
mvn test
```

## Roadmap

1. **Phase 1** - Working app: setup, registration, JWT auth *(current)*
2. Phase 2 - Job application CRUD + search by company
3. Phase 3 - Interview management (rounds, feedback, scheduling)
4. Phase 4 - Status changes, notifications, email reminders
5. Phase 5 - Sorting, filtering, duplicate checks, validation
6. Phase 6 - File management (resumes, logos, cover letters) + performance
7. Phase 7 - AI features + polish
