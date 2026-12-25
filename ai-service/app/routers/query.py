"""RAG Query router."""

from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException, Request, status

from app.models.schemas import QueryRequest, QueryResponse
from app.services.vector_store import AIServiceConfigError

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/query", tags=["query"])


@router.post("", response_model=QueryResponse)
async def run_query(payload: QueryRequest, request: Request):
    rag = request.app.state.rag_pipeline
    try:
        return rag.query(payload)
    except AIServiceConfigError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except Exception as exc:
        msg = str(exc)
        if "quota" in msg.lower() or "rate limit" in msg.lower() or "429" in msg:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Gemini API rate limit reached. Please wait a moment and retry.",
            ) from exc
        logger.exception("RAG query failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"RAG query failed: {msg}",
        ) from exc
