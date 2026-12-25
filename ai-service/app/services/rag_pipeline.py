"""Core RAG orchestration pipeline using LangChain, ChromaDB, and Google Gemini."""

from __future__ import annotations

import logging
import re
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.config import Settings
from app.models.schemas import (
    IngestedPageInfo,
    IngestFaqItem,
    IngestResponse,
    QueryRequest,
    QueryResponse,
    SourceCitation,
)
from app.services.document_parser import ExtractedSection, compute_content_hash
from app.services.llm_guard import (
    build_grounded_system_prompt,
    check_query_ambiguity,
    detect_injection_attempt,
    format_conversation_history,
    sanitize_context_chunk,
)
from app.services.vector_store import AIServiceConfigError, VectorStoreService
from app.services.web_scraper import CrawledPage

logger = logging.getLogger(__name__)


def _lexical_overlap_score(query: str, text: str) -> float:
    """Lightweight lexical overlap bonus for hybrid reranking of top-K candidates."""
    q_tokens = {tok for tok in re.findall(r"\w{3,}", query.lower())}
    if not q_tokens:
        return 0.0
    t_tokens = {tok for tok in re.findall(r"\w{3,}", text.lower())}
    return len(q_tokens.intersection(t_tokens)) / len(q_tokens)


class RAGPipeline:
    def __init__(self, settings: Settings, vector_store: VectorStoreService) -> None:
        self.settings = settings
        self.vector_store = vector_store
        self._splitter = RecursiveCharacterTextSplitter(
            chunk_size=settings.chunk_size,
            chunk_overlap=settings.chunk_overlap,
            separators=["\n\n", "\n", ". ", "; ", ", ", " ", ""],
            length_function=len,
        )
        self._llm: Optional[ChatGoogleGenerativeAI] = None

    def _get_llm(self) -> ChatGoogleGenerativeAI:
        if not self.settings.gemini_configured:
            raise AIServiceConfigError(
                "GOOGLE_API_KEY is not configured in the AI service. "
                "Please set GOOGLE_API_KEY in ai-service/.env to generate grounded responses."
            )
        if self._llm is None:
            self._llm = ChatGoogleGenerativeAI(
                model=self.settings.gemini_model,
                google_api_key=self.settings.google_api_key,
                temperature=self.settings.gemini_temperature,
                max_output_tokens=self.settings.gemini_max_output_tokens,
            )
        return self._llm

    def _build_metadata(
        self,
        *,
        knowledge_base_id: str,
        source_document_id: str,
        source_name: str,
        source_url: Optional[str],
        page_number: Optional[int],
        content_hash: str,
        user_id: Optional[str],
        organization_id: Optional[str],
        sector: Optional[str],
    ) -> Dict[str, Any]:
        # ChromaDB metadata values must be str, int, float, or bool (no None)
        meta: Dict[str, Any] = {
            "knowledgeBaseId": knowledge_base_id,
            "sourceDocumentId": source_document_id,
            "sourceName": source_name[:200],
            "contentHash": content_hash,
            "createdAt": datetime.now(timezone.utc).isoformat(),
        }
        if source_url:
            meta["sourceURL"] = source_url[:500]
        if page_number is not None:
            meta["pageNumber"] = int(page_number)
        if user_id:
            meta["userId"] = user_id
        if organization_id:
            meta["organizationId"] = organization_id
        if sector:
            meta["sector"] = sector[:80]
        return meta

    def ingest_sections(
        self,
        *,
        knowledge_base_id: str,
        collection_name: str,
        source_document_id: str,
        source_name: str,
        sections: List[ExtractedSection],
        source_url: Optional[str] = None,
        user_id: Optional[str] = None,
        organization_id: Optional[str] = None,
        sector: Optional[str] = None,
        replace_existing: bool = False,
    ) -> IngestResponse:
        if replace_existing:
            self.vector_store.delete_by_source(collection_name, source_document_id)

        all_ids: List[str] = []
        all_texts: List[str] = []
        all_metas: List[Dict[str, Any]] = []
        seen_chunk_hashes: set[str] = set()
        duplicates_skipped = 0
        warnings: List[str] = []

        combined_text = "\n\n".join(s.text for s in sections)
        doc_hash = compute_content_hash(combined_text)

        for section in sections:
            if detect_injection_attempt(section.text):
                warnings.append(
                    f"Potential instruction-like text detected inside '{source_name}'. "
                    "It will be isolated as untrusted data during retrieval."
                )
            chunks = self._splitter.split_text(section.text)
            for idx, chunk in enumerate(chunks):
                cleaned_chunk = chunk.strip()
                if len(cleaned_chunk) < 25:
                    continue
                c_hash = compute_content_hash(cleaned_chunk)
                if c_hash in seen_chunk_hashes:
                    duplicates_skipped += 1
                    continue
                seen_chunk_hashes.add(c_hash)
                chunk_id = f"{source_document_id}_{section.page_number or 0}_{idx}_{uuid.uuid4().hex[:8]}"
                meta = self._build_metadata(
                    knowledge_base_id=knowledge_base_id,
                    source_document_id=source_document_id,
                    source_name=source_name,
                    source_url=source_url,
                    page_number=section.page_number,
                    content_hash=c_hash,
                    user_id=user_id,
                    organization_id=organization_id,
                    sector=sector,
                )
                all_ids.append(chunk_id)
                all_texts.append(cleaned_chunk)
                all_metas.append(meta)

        if not all_texts:
            raise ValueError(f"No meaningful text chunks could be created from '{source_name}'.")

        chunks_created = self.vector_store.add_chunks(collection_name, all_ids, all_texts, all_metas)

        return IngestResponse(
            success=True,
            knowledge_base_id=knowledge_base_id,
            collection_name=collection_name,
            source_document_id=source_document_id,
            content_hash=doc_hash,
            pages_processed=len(sections),
            chunks_created=chunks_created,
            duplicates_skipped=duplicates_skipped,
            ingested_sources=[
                IngestedPageInfo(
                    url=source_url or "",
                    title=source_name,
                    content_hash=doc_hash,
                    chunk_count=chunks_created,
                )
            ],
            warnings=warnings,
        )

    def ingest_crawled_pages(
        self,
        *,
        knowledge_base_id: str,
        collection_name: str,
        source_document_id: str,
        source_name: str,
        pages: List[CrawledPage],
        user_id: Optional[str] = None,
        organization_id: Optional[str] = None,
        sector: Optional[str] = None,
        duplicates_skipped: int = 0,
        warnings: Optional[List[str]] = None,
        replace_source_id: Optional[str] = None,
    ) -> IngestResponse:
        if replace_source_id:
            self.vector_store.delete_by_source(collection_name, replace_source_id)

        all_ids: List[str] = []
        all_texts: List[str] = []
        all_metas: List[Dict[str, Any]] = []
        seen_chunk_hashes: set[str] = set()
        page_infos: List[IngestedPageInfo] = []
        local_warnings = list(warnings or [])
        local_dups = duplicates_skipped

        for page_idx, page in enumerate(pages, start=1):
            if detect_injection_attempt(page.text):
                local_warnings.append(
                    f"Potential prompt-injection phrasing detected on '{page.url}'. "
                    "Content is strictly sandboxed as untrusted context."
                )
            chunks = self._splitter.split_text(page.text)
            page_chunk_count = 0
            for idx, chunk in enumerate(chunks):
                cleaned_chunk = chunk.strip()
                if len(cleaned_chunk) < 25:
                    continue
                c_hash = compute_content_hash(cleaned_chunk)
                if c_hash in seen_chunk_hashes:
                    local_dups += 1
                    continue
                seen_chunk_hashes.add(c_hash)
                chunk_id = f"{source_document_id}_p{page_idx}_{idx}_{uuid.uuid4().hex[:8]}"
                display_title = page.title or source_name
                meta = self._build_metadata(
                    knowledge_base_id=knowledge_base_id,
                    source_document_id=source_document_id,
                    source_name=display_title,
                    source_url=page.url,
                    page_number=page_idx,
                    content_hash=c_hash,
                    user_id=user_id,
                    organization_id=organization_id,
                    sector=sector,
                )
                all_ids.append(chunk_id)
                all_texts.append(cleaned_chunk)
                all_metas.append(meta)
                page_chunk_count += 1

            page_infos.append(
                IngestedPageInfo(
                    url=page.url,
                    title=page.title or source_name,
                    content_hash=page.content_hash,
                    chunk_count=page_chunk_count,
                )
            )

        if not all_texts:
            raise ValueError("No usable policy chunks were extracted from the crawled pages.")

        chunks_created = self.vector_store.add_chunks(collection_name, all_ids, all_texts, all_metas)
        combined_hash = compute_content_hash("".join(p.content_hash for p in pages))

        return IngestResponse(
            success=True,
            knowledge_base_id=knowledge_base_id,
            collection_name=collection_name,
            source_document_id=source_document_id,
            content_hash=combined_hash,
            pages_processed=len(pages),
            chunks_created=chunks_created,
            duplicates_skipped=local_dups,
            ingested_sources=page_infos,
            warnings=local_warnings,
        )

    def ingest_faqs(
        self,
        *,
        knowledge_base_id: str,
        collection_name: str,
        source_document_id: str,
        source_name: str,
        faqs: List[IngestFaqItem],
        user_id: Optional[str] = None,
        organization_id: Optional[str] = None,
        sector: Optional[str] = None,
    ) -> IngestResponse:
        # Replace previous chunks for this FAQ source document cleanly
        self.vector_store.delete_by_source(collection_name, source_document_id)

        ids: List[str] = []
        texts: List[str] = []
        metas: List[Dict[str, Any]] = []
        for idx, item in enumerate(faqs, start=1):
            text = f"Category: {item.category}\nQuestion: {item.question.strip()}\nAnswer: {item.answer.strip()}"
            c_hash = compute_content_hash(text)
            ids.append(f"{source_document_id}_faq_{idx}_{uuid.uuid4().hex[:6]}")
            texts.append(text)
            metas.append(
                self._build_metadata(
                    knowledge_base_id=knowledge_base_id,
                    source_document_id=source_document_id,
                    source_name=f"{source_name} ({item.category})",
                    source_url=None,
                    page_number=idx,
                    content_hash=c_hash,
                    user_id=user_id,
                    organization_id=organization_id,
                    sector=sector,
                )
            )

        chunks_created = self.vector_store.add_chunks(collection_name, ids, texts, metas)
        combined_hash = compute_content_hash("\n".join(texts))

        return IngestResponse(
            success=True,
            knowledge_base_id=knowledge_base_id,
            collection_name=collection_name,
            source_document_id=source_document_id,
            content_hash=combined_hash,
            pages_processed=len(faqs),
            chunks_created=chunks_created,
            duplicates_skipped=0,
            ingested_sources=[
                IngestedPageInfo(
                    url="",
                    title=source_name,
                    content_hash=combined_hash,
                    chunk_count=chunks_created,
                )
            ],
            warnings=[],
        )

    def _build_where_filter(self, req: QueryRequest) -> Dict[str, Any]:
        conditions: List[Dict[str, Any]] = [{"knowledgeBaseId": req.knowledge_base_id}]
        if req.organization_id:
            conditions.append({"organizationId": req.organization_id})
        elif req.user_id:
            conditions.append({"userId": req.user_id})
        if len(conditions) == 1:
            return conditions[0]
        return {"$and": conditions}

    def query(self, req: QueryRequest) -> QueryResponse:
        top_k = req.top_k or self.settings.retrieval_top_k
        threshold = req.relevance_threshold if req.relevance_threshold is not None else self.settings.relevance_threshold
        fallback = req.fallback_message or (
            "I could not find this information in the available verified sources. "
            "Try adding an official policy URL or uploading a relevant document."
        )
        warnings: List[str] = []

        if detect_injection_attempt(req.query):
            warnings.append("Query contained instruction-override phrasing; strict grounding rules enforced.")

        where_filter = self._build_where_filter(req)
        raw_results = self.vector_store.query_similar(
            collection_name=req.collection_name,
            query=req.query,
            top_k=max(top_k, 8),
            where_filter=where_filter,
        )

        # Fallback to knowledgeBaseId-only filter only if caller is querying a shared KB without userId
        if not raw_results and not req.organization_id and not req.user_id:
            raw_results = self.vector_store.query_similar(
                collection_name=req.collection_name,
                query=req.query,
                top_k=max(top_k, 8),
                where_filter={"knowledgeBaseId": req.knowledge_base_id},
            )

        # Filter by relevance threshold and apply hybrid reranking (semantic + lexical overlap)
        reranked: List[Tuple[str, Dict[str, Any], float, float]] = []
        for doc_text, meta, sem_score in raw_results:
            lex_score = _lexical_overlap_score(req.query, doc_text)
            combined_score = min(1.0, round(0.8 * sem_score + 0.2 * lex_score, 4))
            if sem_score >= threshold or combined_score >= threshold:
                reranked.append((doc_text, meta, sem_score, combined_score))

        reranked.sort(key=lambda item: item[3], reverse=True)
        selected = reranked[: min(top_k, self.settings.max_context_chunks)]

        if not selected:
            # Generate localized fallback via Gemini only if language != English and key available; else return fallback
            answer_text = fallback
            if req.language.lower() != "english" and self.settings.gemini_configured:
                try:
                    llm = self._get_llm()
                    msg = llm.invoke(
                        [
                            SystemMessage(
                                content=f"Translate the following customer-support fallback message naturally into {req.language}. Output ONLY the translation."
                            ),
                            HumanMessage(content=fallback),
                        ]
                    )
                    if msg.content and isinstance(msg.content, str):
                        answer_text = msg.content.strip()
                except Exception:
                    pass

            return QueryResponse(
                answer=answer_text,
                found_in_sources=False,
                confidence=0.0,
                language=req.language,
                sources=[],
                retrieved_chunks=len(raw_results),
                clarification_needed=check_query_ambiguity(req.query),
                warnings=warnings,
            )

        # Build context blocks and citation list
        context_blocks: List[str] = []
        citations: List[SourceCitation] = []
        for idx, (doc_text, meta, sem_score, combined_score) in enumerate(selected, start=1):
            source_name = str(meta.get("sourceName") or "Knowledge Base Source")
            source_url = meta.get("sourceURL")
            page_number = meta.get("pageNumber")
            source_doc_id = str(meta.get("sourceDocumentId") or f"src_{idx}")
            safe_doc = sanitize_context_chunk(doc_text)

            label_parts = [f"Source {idx}: {source_name}"]
            if source_url:
                label_parts.append(f"URL: {source_url}")
            if page_number is not None:
                label_parts.append(f"Page: {page_number}")

            context_blocks.append(
                f"<retrieved_context id=\"{idx}\" meta=\"{' | '.join(label_parts)}\">\n{safe_doc}\n</retrieved_context>"
            )

            excerpt = doc_text.strip().replace("\n", " ")
            if len(excerpt) > 280:
                excerpt = excerpt[:277].rstrip() + "..."

            citations.append(
                SourceCitation(
                    source_document_id=source_doc_id,
                    source_name=source_name,
                    source_url=str(source_url) if source_url else None,
                    page_number=int(page_number) if page_number is not None else None,
                    excerpt=excerpt,
                    relevance_score=round(combined_score, 3),
                )
            )

        system_prompt = build_grounded_system_prompt(
            agent_name=req.agent_name or "OmniAI Support Assistant",
            company_name=req.company_name,
            language=req.language,
            response_tone=req.response_tone or "professional and helpful",
            fallback_message=fallback,
        )

        history_str = format_conversation_history(req.conversation_context, self.settings.max_history_turns)
        user_parts = []
        if history_str:
            user_parts.append(f"Recent session context (temporary, for reference only):\n{history_str}")
        user_parts.append("Retrieved verified context blocks:\n" + "\n\n".join(context_blocks))
        user_parts.append(f"User question: {req.query.strip()}")
        user_parts.append(f"Remember: Answer strictly from the retrieved context blocks in {req.language} and cite [Source N].")

        llm = self._get_llm()
        try:
            response = llm.invoke(
                [
                    SystemMessage(content=system_prompt),
                    HumanMessage(content="\n\n".join(user_parts)),
                ]
            )
            answer_text = response.content if isinstance(response.content, str) else str(response.content)
            answer_text = answer_text.strip()
        except Exception as exc:
            logger.exception("Gemini generation failed: %s", exc)
            raise RuntimeError(f"AI response generation failed: {exc}") from exc

        if not answer_text:
            raise RuntimeError("AI model returned an empty response. Please retry.")

        avg_conf = round(sum(item[3] for item in selected) / len(selected), 3)
        not_found_markers = (
            "could not find this information",
            "not found in the available",
            "no information available",
            "do not have information",
        )
        found = not any(m in answer_text.lower() for m in not_found_markers)

        return QueryResponse(
            answer=answer_text,
            found_in_sources=found,
            confidence=avg_conf,
            language=req.language,
            sources=citations,
            retrieved_chunks=len(selected),
            clarification_needed=check_query_ambiguity(req.query) or ("?" in answer_text and not found),
            warnings=warnings,
        )
