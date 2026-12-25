# OmniAI — API Reference

Base URL (local development): `http://localhost:5000/api`

All endpoints except `/api/health` require a valid Firebase ID token in the `Authorization` header:

```http
Authorization: Bearer <FIREBASE_ID_TOKEN>
```

---

## Health

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/health` | Public | Returns backend, MongoDB, Firebase Admin, and FastAPI AI service status. |

---

## Users

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/users/me` | Get authenticated user profile, preferred language, recent company selections (metadata only), and counts. |
| `PUT` | `/api/users/me` | Create or update user profile (`fullName`, `preferredLanguage`). |
| `POST` | `/api/users/me/recent-selections` | Record a recent company selection (metadata only, no chat content). |
| `DELETE` | `/api/users/me` | Delete user account, private KBs, owned organizations, files, vectors, and Firebase Auth user. |

---

## Sectors & Predefined Website Catalogue

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/sectors` | List active sectors with predefined and user-saved website counts. |
| `GET` | `/api/sectors/:sectorId/websites` | List predefined companies and user's saved custom websites for a sector. |
| `GET` | `/api/websites` | Search/list predefined companies (`?sectorId=&search=`). |
| `GET` | `/api/websites/:websiteId` | Get details and shared knowledge-base status for a predefined company. |

---

## Saved Websites (Personal Catalogue)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/saved-websites` | Save a custom website (`companyName`, `websiteUrl`, `sectorId`, `knowledgeBaseId`). Prevents duplicate normalized domains per user. Promotes temporary KB to permanent. |
| `GET` | `/api/saved-websites` | List user's saved custom websites (`?sectorId=`). |
| `PUT` | `/api/saved-websites/:id` | Update `companyName` or `sectorId`. |
| `DELETE` | `/api/saved-websites/:id` | Delete saved website and safely delete its private KB, files, and Chroma vectors. |

---

## Knowledge Bases & Ingestion

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/knowledge-bases` | Initialize a new KB (personal or organization). |
| `POST` | `/api/knowledge-bases/ingest-url` | SSRF-validated, robots.txt-respecting URL crawl and RAG indexing (`url`, optional `knowledgeBaseId`, `organizationId`, `displayName`, `sectorId`, `isTemporary`, `maxPages`). |
| `POST` | `/api/knowledge-bases/upload` | `multipart/form-data` upload (`file`: PDF/DOCX/TXT/MD, max 10 MB) with magic-byte validation, SHA-256 deduplication, and RAG indexing. |
| `POST` | `/api/knowledge-bases/:id/faq` | Ingest manual FAQ entries (`sourceName`, `faqs: [{ question, answer, category }]`). |
| `POST` | `/api/knowledge-bases/:id/persist` | Promote a temporary KB to permanent storage. |
| `GET` | `/api/knowledge-bases/:id/status` | Check KB readiness, total chunks, and stale source count. |
| `GET` | `/api/knowledge-bases/:id/sources` | List all sources in a KB (including staleness flags). |
| `POST` | `/api/knowledge-bases/:id/refresh` | Re-crawl all URL sources and increment KB version. |
| `DELETE` | `/api/knowledge-bases/:id/sources/:sourceId` | Remove a source from MongoDB, file storage, and ChromaDB. |
| `DELETE` | `/api/knowledge-bases/:id` | Delete an entire KB, all files, and its ChromaDB collection. |

---

## Organizations & AI Agents

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/organizations` | Create an isolated organization workspace, KB, and default agent config. |
| `GET` | `/api/organizations` | List organizations owned by the authenticated user. |
| `GET` | `/api/organizations/:id` | Get organization details, KB metadata, and agent configuration. |
| `PUT` | `/api/organizations/:id` | Update organization metadata. |
| `DELETE` | `/api/organizations/:id` | Delete organization, KB, files, vectors, and agent configuration. |
| `POST` | `/api/organizations/:id/agent` | Create or replace agent configuration (`agentName`, `welcomeMessage`, `responseLanguage`, `responseTone`, `fallbackMessage`). |
| `GET` | `/api/organizations/:id/agent` | Fetch organization agent configuration. |
| `PUT` | `/api/organizations/:id/agent` | Update organization agent configuration. |

---

## RAG Chat & Feedback

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/chat/query` | Run grounded multilingual RAG query (`knowledgeBaseId`, `query`, optional `language`, `companyName`, `organizationId`, `conversationContext`). **Conversations are never persisted in MongoDB.** |
| `POST` | `/api/feedback` | Record `helpful` / `not_helpful` feedback with non-sensitive `sourceReference`. |

---

## Internal Python FastAPI AI Service (`http://localhost:8000`)

Protected by `X-Internal-API-Key` header matching `INTERNAL_API_SECRET`.

- `GET /health` — Liveness probe
- `GET /ready` — ChromaDB + Gemini configuration readiness probe
- `POST /ingest/url` — Safe policy page crawl, chunking, embedding, and ChromaDB upsert
- `POST /ingest/document` — Multipart PDF/DOCX/TXT extraction, chunking, embedding, and ChromaDB upsert
- `POST /ingest/faq` — Structured FAQ chunking and embedding
- `DELETE /ingest/collections/{collection_name}/sources/{source_document_id}` — Remove source vectors
- `DELETE /ingest/collections/{collection_name}` — Remove entire KB collection
- `POST /query` — Vector retrieval, metadata isolation, relevance threshold, hybrid rerank, and grounded Gemini generation with citations
