"""Ingestion routes: safe URL crawling, document upload parsing, FAQ ingestion, and cleanup."""

from __future__ import annotations

import logging
import uuid
from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile, status

from app.models.schemas import DeleteSourceResponse, IngestFaqRequest, IngestResponse, IngestUrlRequest
from app.security import UnsafeURLError
from app.services.document_parser import DocumentParseError, parse_document
from app.services.vector_store import AIServiceConfigError
from app.services.web_scraper import crawl_policy_pages

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/ingest", tags=["ingestion"])


@router.post("/url", response_model=IngestResponse)
async def ingest_url(payload: IngestUrlRequest, request: Request):
    settings = request.app.state.settings
    rag = request.app.state.rag_pipeline
    source_doc_id = payload.source_document_id or f"url_{uuid.uuid4().hex[:12]}"

    try:
        pages, duplicates_skipped, warnings = await crawl_policy_pages(
            payload.url,
            settings=settings,
            max_pages=payload.max_pages,
            max_depth=payload.max_depth,
        )
        result = rag.ingest_crawled_pages(
            knowledge_base_id=payload.knowledge_base_id,
            collection_name=payload.collection_name,
            source_document_id=source_doc_id,
            source_name=payload.source_name or payload.url,
            pages=pages,
            user_id=payload.user_id,
            organization_id=payload.organization_id,
            sector=payload.sector,
            duplicates_skipped=duplicates_skipped,
            warnings=warnings,
            replace_source_id=payload.replace_source_id,
        )
        return result
    except AIServiceConfigError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except UnsafeURLError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("URL ingestion failed for %s: %s", payload.url, exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to ingest URL: {exc}",
        ) from exc


@router.post("/document", response_model=IngestResponse)
async def ingest_document(
    request: Request,
    file: UploadFile = File(...),
    knowledge_base_id: str = Form(...),
    collection_name: str = Form(...),
    source_document_id: Optional[str] = Form(default=None),
    source_name: Optional[str] = Form(default=None),
    user_id: Optional[str] = Form(default=None),
    organization_id: Optional[str] = Form(default=None),
    sector: Optional[str] = Form(default=None),
):
    settings = request.app.state.settings
    rag = request.app.state.rag_pipeline
    doc_id = source_document_id or f"doc_{uuid.uuid4().hex[:12]}"
    filename = file.filename or "document.txt"

    try:
        raw_bytes = await file.read()
        sections = parse_document(raw_bytes, filename, max_bytes=settings.max_document_bytes)
        return rag.ingest_sections(
            knowledge_base_id=knowledge_base_id,
            collection_name=collection_name,
            source_document_id=doc_id,
            source_name=source_name or filename,
            sections=sections,
            source_url=None,
            user_id=user_id,
            organization_id=organization_id,
            sector=sector,
            replace_existing=True,
        )
    except AIServiceConfigError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except DocumentParseError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Document ingestion failed for %s: %s", filename, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Document processing failed: {exc}",
        ) from exc


@router.post("/faq", response_model=IngestResponse)
async def ingest_faq(payload: IngestFaqRequest, request: Request):
    rag = request.app.state.rag_pipeline
    try:
        return rag.ingest_faqs(
            knowledge_base_id=payload.knowledge_base_id,
            collection_name=payload.collection_name,
            source_document_id=payload.source_document_id,
            source_name=payload.source_name,
            faqs=payload.faqs,
            user_id=payload.user_id,
            organization_id=payload.organization_id,
            sector=payload.sector,
        )
    except AIServiceConfigError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("FAQ ingestion failed: %s", exc)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)) from exc


@router.delete("/collections/{collection_name}/sources/{source_document_id}", response_model=DeleteSourceResponse)
async def delete_source(collection_name: str, source_document_id: str, request: Request):
    vector_store = request.app.state.vector_store
    deleted = vector_store.delete_by_source(collection_name, source_document_id)
    return DeleteSourceResponse(success=True, deleted_chunks=deleted)


@router.delete("/collections/{collection_name}")
async def delete_collection(collection_name: str, request: Request):
    vector_store = request.app.state.vector_store
    deleted = vector_store.delete_collection(collection_name)
    return {"success": deleted, "collection_name": collection_name}
