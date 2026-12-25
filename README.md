# OmniAI — Multilingual RAG-Based Customer Support Platform

> **Intelligent Support. Every Language. Every Organization.**

OmniAI is a full-stack, production-oriented customer support platform powered by **React**, **Node.js + Express**, **MongoDB (Mongoose)**, **Firebase Authentication**, **Python + FastAPI**, **LangChain**, **ChromaDB**, and **Google Gemini**.

It serves two isolated use cases:

1. **Personal Customer Support**: Browse backend-configured industry sectors (E-commerce, Banking, Education, Travel, Healthcare, Telecommunications, Technology and Software), query company policies, or add custom publicly accessible websites with consent-based saving (`Save Website` vs `Use Only for Now`).
2. **Organization Customer Support**: Create an isolated organization workspace, ingest website URLs, upload PDF/DOCX/TXT documents, add manual FAQs, customize your AI agent (name, welcome message, language, tone, fallback), and verify grounding inside **Test Your AI Agent**.

---

## Architecture

```text
React Frontend (Vite, Port 5173)
        │  REST API + Firebase ID Token
        ▼
Node.js + Express Backend (Port 5000)
  ├── Firebase Admin Verification & Authorization
  ├── MongoDB / Mongoose (9 Collections — NO ChatHistory)
  ├── File Storage Abstraction (Local dev / GCS or S3 hooks)
  └── SSRF Guard, Rate Limiting, Input Validation (Zod)
        │  Internal REST API (X-Internal-API-Key)
        ▼
Python + FastAPI AI Service (Port 8000)
  ├── SSRF-Safe Policy Crawler (robots.txt + depth/page/size limits)
  ├── Document Parser (PDF, DOCX, TXT, MD + magic-byte & corrupt checks)
  ├── LangChain Recursive Text Splitter (configurable chunk size/overlap)
  ├── Persistent ChromaDB Vector Store (tenant-isolated collections)
  └── Google Gemini Embeddings & Grounded Multilingual Generation
```

---

## Project Structure

```text
OmniDesk/
├── ai-service/               # Python FastAPI RAG & document pipeline
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── security.py       # SSRF, DNS, redirect & robots.txt guards
│   │   ├── models/schemas.py
│   │   ├── routers/          # health, ingestion, query
│   │   └── services/         # web_scraper, document_parser, vector_store, rag_pipeline, llm_guard
│   ├── tests/
│   ├── Dockerfile
│   └── requirements.txt
├── backend/                  # Node.js Express REST API
│   ├── src/
│   │   ├── app.js / server.js
│   │   ├── config/           # env, db, firebase
│   │   ├── models/           # 9 Mongoose schemas (no ChatHistory)
│   │   ├── middleware/       # auth, upload, validate, rateLimit, errorHandler
│   │   ├── services/         # aiServiceClient, storageService, urlSecurity, kbService, seedService
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── jobs/             # Retention cleanup for temporary KBs
│   │   └── tests/
│   ├── Dockerfile
│   └── package.json
├── frontend/                 # React 18 + Vite SaaS UI
│   ├── src/
│   │   ├── config/           # firebase.js, constants.js
│   │   ├── context/          # AuthContext, ToastContext
│   │   ├── services/         # Axios API client & endpoint wrappers
│   │   ├── styles/           # tokens.css, global.css, components.css
│   │   ├── components/       # common, layout, landing, personal, organization, chat
│   │   └── pages/            # Public, Auth, Dashboard, Personal, Organization
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docs/API.md               # Complete REST API reference
├── docker-compose.yml        # Full stack container orchestration
├── render.yaml               # Render Blueprint deployment
└── .env.example              # Root environment template
```

---

## MongoDB Collections

- `Users` (no plaintext passwords — Firebase Auth UID only; metadata-only `recentSelections`)
- `SectorCatalogue` (7 configurable sectors)
- `WebsiteCatalogue` (20 predefined companies with official URLs & verified policy links)
- `UserSavedWebsites` (unique index on `userId + normalizedDomain`)
- `Organizations`
- `KnowledgeBases` (with versioning, status, `isTemporary`, and `expiresAt`)
- `KnowledgeBaseSources` (URL, PDF, DOCX, TXT, FAQ metadata, content hashes, staleness)
- `AgentConfigurations`
- `Feedback` (helpful / not helpful + source reference only)

**No `ChatHistory` collection is created.** Conversations live strictly in browser session memory and are discarded when you close or switch chats.

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js** 20+
- **Python** 3.11+
- **MongoDB** 6/7+ (local or MongoDB Atlas)
- **Firebase project** with Email/Password Authentication enabled
- **Google Gemini API key** from Google AI Studio

### 1. Configure Environment Variables

Copy each `.env.example` to `.env` and fill in your credentials:

```bash
cp ai-service/.env.example ai-service/.env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Make sure `INTERNAL_API_SECRET` matches in both `ai-service/.env` and `backend/.env`.

### 2. Start the Python FastAPI AI Service

```bash
cd ai-service
python -m venv .venv
# Windows: .venv\Scripts\activate   |   macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Verify: `http://localhost:8000/ready`

### 3. Start the Node.js Express Backend

```bash
cd backend
npm install
npm run dev
```

On startup, the backend connects to MongoDB, verifies/seeds the 7 sectors and 20 predefined companies idempotently, and starts the temporary KB retention cleanup job.

Verify: `http://localhost:5000/api/health`

### 4. Start the React Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Running With Docker Compose

```bash
cp .env.example .env
# Fill in GOOGLE_API_KEY, INTERNAL_API_SECRET, and Firebase credentials in .env
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/health`
- AI Service: `http://localhost:8000/ready`

---

## Security Highlights

- **SSRF Defense**: Both Node.js and Python validate HTTP/HTTPS only, reject embedded credentials and non-standard ports, resolve DNS and block loopback/RFC-1918/link-local/cloud-metadata IPs on every request and redirect hop.
- **Crawler Safety**: Respects `robots.txt`, enforces crawl depth, page count, byte size, and timeout limits, and deduplicates by normalized URL and SHA-256 content hash.
- **File Upload Safety**: Allowlist extensions (`pdf`, `docx`, `txt`, `md`), size limits, magic-byte verification, corrupted/empty/password-protected PDF detection, and duplicate SHA-256 rejection.
- **Prompt-Injection Defense**: Retrieved chunks are sandboxed inside XML-style delimiters with explicit instructions forbidding instruction overrides, role hijacking, or secret disclosure.
- **Strict Tenant Isolation**: Every private KB, saved website, organization workspace, and vector query verifies ownership and filters by `knowledgeBaseId` + `userId` or `organizationId`.

---

## Testing

### Backend tests
```bash
cd backend
npm test
```

### AI Service tests
```bash
cd ai-service
pytest -v
```

### Frontend production build check
```bash
cd frontend
npm run build
```

---

## Deployment

### Render (Blueprint)
This repository includes [`render.yaml`](./render.yaml) defining:
1. `omniai-ai-service` (Python web service with persistent disk for ChromaDB)
2. `omniai-backend` (Node.js web service)
3. `omniai-frontend` (Static Vite site with SPA rewrite rules)

### AWS / Google Cloud
- Build and push the three Dockerfiles (`ai-service/Dockerfile`, `backend/Dockerfile`, `frontend/Dockerfile`) to ECR / Artifact Registry.
- Run on ECS/Fargate or Cloud Run with MongoDB Atlas, a persistent volume (or managed vector store) for ChromaDB, and GCS/S3 for uploaded documents.
- Configure secrets via AWS Secrets Manager or GCP Secret Manager.

---

## API Documentation

See [docs/API.md](./docs/API.md) for the complete REST API reference.
