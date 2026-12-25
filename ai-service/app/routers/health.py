from fastapi import APIRouter, Request

router = APIRouter(tags=["health"])


@router.get("/health")
async def health():
    return {"status": "ok", "service": "omniai-ai-service"}


@router.get("/ready")
async def ready(request: Request):
    vector_store = request.app.state.vector_store
    settings = request.app.state.settings
    chroma_ok = vector_store.health_check()
    return {
        "status": "ready" if chroma_ok else "degraded",
        "chromadb": chroma_ok,
        "gemini_configured": settings.gemini_configured,
        "model": settings.gemini_model,
        "embedding_model": settings.gemini_embedding_model,
        "chunk_size": settings.chunk_size,
        "chunk_overlap": settings.chunk_overlap,
        "retrieval_top_k": settings.retrieval_top_k,
        "relevance_threshold": settings.relevance_threshold,
    }
