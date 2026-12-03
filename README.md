# Rationale

Rationale is an Architecture Decision Record platform that preserves the context behind technical choices.

## Prerequisites

- Node.js 22+
- npm 10+
- A MongoDB Atlas connection string (optional for running the Phase 1 health/API UI, required for a connected database)

## Setup

1. Copy `.env.example` to `.env` and provide values appropriate to your environment.
2. Install dependencies with `npm install`.
3. Start both applications with `npm run dev`.

The frontend is served at `http://localhost:3000`; the API is served at `http://localhost:4000`.

Open `/register` to create an account, or `/login` to sign in. Configure `JWT_SECRET` before using authentication; use a unique random value of at least 32 characters.

## Verification commands

```sh
npm run typecheck
npm run lint
npm run test
npm run build
```

## Environment variables

| Variable | Used by | Required | Purpose |
| --- | --- | --- | --- |
| `PORT` | API | No | API port; defaults to `4000`. |
| `NODE_ENV` | API | No | Runtime environment; defaults to `development`. |
| `MONGODB_URI` | API | For database connection | MongoDB Atlas connection string. |
| `CORS_ORIGIN` | API | No | Allowed web origin; defaults to `http://localhost:3000`. |
| `JWT_SECRET` | API | For authentication | Random 32+ character signing secret for session JWTs. |
| `JWT_EXPIRES_IN` | API | No | JWT lifetime; defaults to `7d`. |
| `NEXT_PUBLIC_API_URL` | Web | No | Public REST base URL; defaults to `http://localhost:4000/api/v1`. |
| `GEMINI_API_KEY` | API | Phase 5 only | Reserved backend-only Gemini credential. |

See [architecture documentation](docs/architecture.md) for the Phase 1 boundary and [API documentation](docs/api-documentation.md) for endpoint details.
