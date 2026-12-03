# Architecture

Rationale is an npm-workspaces monorepo with independent deployment units:

- `apps/web`: Next.js App Router frontend deployed to Vercel.
- `apps/api`: Express REST API deployed to Render.
- MongoDB Atlas: the API is the only component that connects to it.

The web app communicates with the API using `NEXT_PUBLIC_API_URL`; no browser code accesses MongoDB or backend secrets. API routes use the `/api/v1` prefix and return a consistent `{ success, data }` response shape for successful requests.

Phase 1 supplies `GET /api/v1/health`. Database configuration is optional during local foundation development so the health route can confirm API connectivity before Atlas credentials exist. When `MONGODB_URI` is provided, the API connects during startup.

Authentication is handled by the Express API. Passwords are salted and hashed with bcrypt; successful login or registration sets an HttpOnly JWT cookie. The browser receives user information but never the JWT value. Backend authorization middleware verifies the cookie before protected routes run.

Future domain modules will own their model, route, controller, service, validation, and type files. AI concerns will remain backend-only and separate categorization, embedding, retrieval, and contradiction-analysis services.

## AI Architecture & Google Gemini Integration

AI processing is strictly backend-only. The frontend never accesses Gemini API keys or endpoints directly.

### Models Used
- **Text Generation / Structured Analysis & Review**: `gemini-3.5-flash-lite`
  - Used for ADR categorization, smart tagging, and executive summaries.
  - Used for advisory architectural contradiction analysis between sibling ADRs.
- **Vector Embeddings**: `gemini-embedding-2`
  - Output dimensionality: **768** (configured explicitly via Matryoshka Representation Learning).
  - Used for conceptual and semantic ADR search.

### Vector Search Architecture & Current Limitations
- **Current Execution**: Semantic retrieval computes vector embeddings using `gemini-embedding-2` and performs in-memory cosine similarity across the authenticated user's owned decisions in Node.js.
- **Limitation**: Native MongoDB Atlas `$vectorSearch` is not executed directly inside MongoDB Atlas unless an Atlas Search vector index is manually created in the MongoDB Atlas console (due to requiring administrative cluster privileges not available in code).
- **Atlas Vector Search Manual Configuration**:
  To enable native Atlas Vector Search on the cluster:
  1. Open the MongoDB Atlas Console -> Database Deployments -> Atlas Search.
  2. Create an Atlas Vector Search Index on the `decisions` collection.
  3. Use the following index definition:
     ```json
     {
       "fields": [
         {
           "type": "vector",
           "path": "embedding.values",
           "numDimensions": 768,
           "similarity": "cosine"
         },
         {
           "type": "filter",
           "path": "owner"
         },
         {
           "type": "filter",
           "path": "project"
         }
       ]
     }
     ```
  4. Name the index `vector_index`.
  When this index is present in your Atlas deployment, `$vectorSearch` pipeline stages can be executed. Until then, Rationale's built-in fallback securely computes cosine similarity across owned decisions in Node.js with identical similarity scoring.
