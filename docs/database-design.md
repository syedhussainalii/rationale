# Database design

MongoDB Atlas is the production datastore.

## Ownership hierarchy

1. A user owns projects.
2. A project owns decisions.
3. Every project and decision query is scoped to the authenticated owner ID.

## Collections & schemas

### Users (`User`)
- `name`: string (2-100 characters)
- `email`: string (unique, lowercase, indexed)
- `passwordHash`: string (bcrypt salt rounds = 12, hidden by default)
- `timestamps`: `createdAt`, `updatedAt`

### Projects (`Project`)
- `name`: string (2-120 characters)
- `description`: string (up to 2,000 characters)
- `technologyStack`: array of strings
- `owner`: ObjectId reference to `User` (indexed)
- `timestamps`: `createdAt`, `updatedAt`
- Compound index: `{ owner: 1, updatedAt: -1 }`

### Decisions (`Decision`)
- `project`: ObjectId reference to `Project` (indexed)
- `owner`: ObjectId reference to `User` (indexed)
- `title`: string (up to 200 characters)
- `context`: string (up to 10,000 characters)
- `decision`: string (up to 10,000 characters)
- `rationale`: string (up to 10,000 characters)
- `consequences`: string (up to 10,000 characters)
- `tags`: array of strings (up to 30 items)
- `status`: enum (`Proposed`, `Accepted`, `Deprecated`, `Superseded`)
- `history`: subdocument array tracking `{ action, occurredAt, status }`
  - `action`: `created` | `updated` | `status_changed`
- `ai`: subdocument tracking `{ categories: string[], tags: string[], summary: string }`
- `embedding`: subdocument tracking `{ model: string, dimension: number, values: number[] }` (excluded from default selection via `select: false`)
- `timestamps`: `createdAt`, `updatedAt`
- Indexes:
  - `{ owner: 1, project: 1, updatedAt: -1 }`
  - `{ owner: 1, status: 1, updatedAt: -1 }`
  - `{ owner: 1, tags: 1 }`
  - Full-text index: `{ title: "text", context: "text", decision: "text", rationale: "text" }`

