# API documentation

Base URL: `http://localhost:4000/api/v1`

## Health check

`GET /health`

Returns HTTP 200 when the Express API is running. The `database` field reports whether MongoDB is connected; it does not make the endpoint fail before a local Atlas connection is configured.

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "rationale-api",
    "timestamp": "2026-01-01T00:00:00.000Z",
    "database": "connected"
  }
}
```

## Authentication

All authentication routes are under `/auth`. Successful registration and login responses set an HttpOnly `auth_token` cookie; the token is never returned in JSON.

- `POST /auth/register` — body: `{ "name", "email", "password" }`; password minimum is 12 characters.
- `POST /auth/login` — body: `{ "email", "password" }`.
- `POST /auth/logout` — clears the session cookie.
- `GET /auth/me` — requires the session cookie (or an `Authorization: Bearer` token for non-browser clients).

## Projects

All project endpoints require authentication and scope their database queries to the signed-in user.

- `POST /projects` — create a project with `name`, `description`, and optional `technologyStack` array.
- `GET /projects` — list the signed-in user’s projects, most recently updated first.
- `GET /projects/:projectId` — retrieve one owned project.
- `PATCH /projects/:projectId` — update one or more editable project fields.
- `DELETE /projects/:projectId` — delete one owned project.

## Decisions

All decision endpoints require authentication and only return decisions owned by the signed-in user.

- `POST /decisions` — create an ADR with a project ID, title, context, decision, rationale, consequences, tags, and status.
- `GET /decisions` — list decisions. Optional filters: `projectId`, `status`, `tag`, and `search`.
- `GET /decisions/:decisionId` — retrieve one owned decision, including its history timeline and AI insights (if analyzed).
- `PATCH /decisions/:decisionId` — update authored fields; every change appends a history entry.
- `DELETE /decisions/:decisionId` — delete one owned decision.
- `POST /decisions/:decisionId/analyze` — analyzes the decision using Gemini AI to generate architectural categories, technical tags, and an executive summary. Requires backend `GEMINI_API_KEY`. Returns the updated decision with populated `ai` object.
- `GET /decisions/search/semantic` — semantic vector search querying decisions by conceptual meaning using Gemini `gemini-embedding-2` (768-dim) embeddings and cosine similarity. Query parameters: `q` (required), optional `projectId`. Returns results ordered by similarity score.
- `POST /decisions/:decisionId/contradictions` — checks the target decision against all sibling decisions within the same project for architectural contradictions, mutually exclusive designs, or architectural regressions using Gemini AI. Returns `{ hasContradictions: boolean, conflicts: Array }`.

## Analytics

All analytics endpoints require authentication and scope aggregations to the signed-in user.

- `GET /analytics` — retrieves comprehensive architectural insights and metrics across the user's systems:
  - `summary`: total projects, total decisions, status counts (accepted, proposed, deprecated, superseded), and count of AI-analyzed decisions.
  - `statusBreakdown`: array of `{ status, count }`.
  - `categoryBreakdown`: aggregated counts across Gemini AI architectural categories (e.g., Database, Security, Infrastructure).
  - `topTags`: most frequently referenced technical keywords.
  - `projectMetrics`: per-project decision velocity and accepted count.
  - `recentActivity`: latest ADR lifecycle changes and creations with timestamps.
