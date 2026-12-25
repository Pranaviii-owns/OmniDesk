"""OmniAI FastAPI RAG Service entrypoint."""

from __future__ import annotations

import hmac
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.routers import health, ingestion, query
from app.services.rag_pipeline import RAGPipeline
from app.services.vector_store import VectorStoreService

settings = get_settings()
logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("omniai.ai")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting %s (model=%s, chroma=%s)", settings.app_name, settings.gemini_model, settings.chroma_persist_dir)
    if not settings.gemini_configured:
        logger.warning("GOOGLE_API_KEY is not configured. Ingestion and RAG endpoints will return HTTP 503.")
    if not settings.internal_api_secret:
        logger.warning("INTERNAL_API_SECRET is empty. Configure it in production to protect internal endpoints.")

    vector_store = VectorStoreService(settings)
    rag_pipeline = RAGPipeline(settings, vector_store)

    app.state.settings = settings
    app.state.vector_store = vector_store
    app.state.rag_pipeline = rag_pipeline
    yield
    logger.info("Shutting down %s", settings.app_name)


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Multilingual Retrieval-Augmented Generation service powered by LangChain, ChromaDB, and Google Gemini.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.middleware("http")
async def verify_internal_secret(request: Request, call_next):
    # Allow health/readiness probes and OpenAPI docs without internal key
    open_paths = {"/health", "/ready", "/docs", "/redoc", "/openapi.json"}
    if request.url.path in open_paths or request.method == "OPTIONS":
        return await call_next(request)

    expected = settings.internal_api_secret
    if expected:
        provided = request.headers.get("X-Internal-API-Key", "")
        if not provided or not hmac.compare_digest(provided, expected):
            return JSONResponse(
                status_code=status.HTTP_401_UNAUTHORIZED,
                content={"detail": "Unauthorized internal service request."},
            )
    return await call_next(request)


app.include_router(health.router)
app.include_router(ingestion.router)
app.include_router(query.router)
