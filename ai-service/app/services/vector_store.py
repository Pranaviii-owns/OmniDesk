"""Persistent ChromaDB vector store with Gemini embeddings and strict tenant isolation."""

from __future__ import annotations

import logging
import os
import re
from typing import Any, Dict, List, Optional, Tuple

import chromadb
from chromadb.config import Settings as ChromaSettings
from langchain_google_genai import GoogleGenerativeAIEmbeddings

from app.config import Settings

logger = logging.getLogger(__name__)


class AIServiceConfigError(RuntimeError):
    """Raised when required external AI credentials or DBs are unavailable."""


def sanitize_collection_name(raw_name: str) -> str:
    """Ensure ChromaDB collection names match [a-zA-Z0-9._-] with length 3..63."""
    cleaned = re.sub(r"[^a-zA-Z0-9._-]+", "_", raw_name.strip()).strip("._-")
    if len(cleaned) < 3:
        cleaned = f"kb_{cleaned}_col"
    return cleaned[:63]


class VectorStoreService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        os.makedirs(settings.chroma_persist_dir, exist_ok=True)
        self._client = chromadb.PersistentClient(
            path=settings.chroma_persist_dir,
            settings=ChromaSettings(anonymized_telemetry=False),
        )
        self._embeddings: Optional[GoogleGenerativeAIEmbeddings] = None

    def _get_embeddings(self) -> GoogleGenerativeAIEmbeddings:
        if not self.settings.gemini_configured:
            raise AIServiceConfigError(
                "GOOGLE_API_KEY is not configured in the AI service. "
                "Please set GOOGLE_API_KEY in ai-service/.env to enable embeddings and RAG."
            )
        if self._embeddings is None:
            self._embeddings = GoogleGenerativeAIEmbeddings(
                model=self.settings.gemini_embedding_model,
                google_api_key=self.settings.google_api_key,
            )
        return self._embeddings

    def health_check(self) -> bool:
        try:
            self._client.heartbeat()
            return True
        except Exception as exc:
            logger.error("ChromaDB heartbeat failed: %s", exc)
            return False

    def get_or_create_collection(self, collection_name: str):
        safe_name = sanitize_collection_name(collection_name)
        return self._client.get_or_create_collection(
            name=safe_name,
            metadata={"hnsw:space": "cosine"},
        )

    def add_chunks(
        self,
        collection_name: str,
        ids: List[str],
        texts: List[str],
        metadatas: List[Dict[str, Any]],
    ) -> int:
        if not texts:
            return 0
        embeddings_model = self._get_embeddings()
        collection = self.get_or_create_collection(collection_name)

        # Embed in batches to stay well within Gemini API limits
        batch_size = 64
        total = 0
        for i in range(0, len(texts), batch_size):
            batch_texts = texts[i : i + batch_size]
            batch_ids = ids[i : i + batch_size]
            batch_meta = metadatas[i : i + batch_size]
            vectors = embeddings_model.embed_documents(batch_texts)
            collection.upsert(
                ids=batch_ids,
                embeddings=vectors,
                documents=batch_texts,
                metadatas=batch_meta,
            )
            total += len(batch_texts)
        return total

    def query_similar(
        self,
        collection_name: str,
        query: str,
        top_k: int,
        where_filter: Optional[Dict[str, Any]] = None,
    ) -> List[Tuple[str, Dict[str, Any], float]]:
        """
        Query collection using cosine similarity.
        Returns list of (document_text, metadata, similarity_score in [0, 1]).
        """
        safe_name = sanitize_collection_name(collection_name)
        try:
            collection = self._client.get_collection(name=safe_name)
        except Exception:
            return []

        if collection.count() == 0:
            return []

        embeddings_model = self._get_embeddings()
        query_vector = embeddings_model.embed_query(query)

        kwargs: Dict[str, Any] = {
            "query_embeddings": [query_vector],
            "n_results": min(top_k, collection.count()),
            "include": ["documents", "metadatas", "distances"],
        }
        if where_filter:
            kwargs["where"] = where_filter

        results = collection.query(**kwargs)
        docs = (results.get("documents") or [[]])[0]
        metas = (results.get("metadatas") or [[]])[0]
        dists = (results.get("distances") or [[]])[0]

        output: List[Tuple[str, Dict[str, Any], float]] = []
        for doc, meta, dist in zip(docs, metas, dists):
            # Chroma cosine distance = 1 - cosine_similarity, typically in [0, 2]
            similarity = max(0.0, min(1.0, 1.0 - float(dist)))
            output.append((doc, meta or {}, similarity))

        return output

    def delete_by_source(self, collection_name: str, source_document_id: str) -> int:
        safe_name = sanitize_collection_name(collection_name)
        try:
            collection = self._client.get_collection(name=safe_name)
        except Exception:
            return 0
        existing = collection.get(where={"sourceDocumentId": source_document_id})
        ids = existing.get("ids") or []
        if ids:
            collection.delete(ids=ids)
        return len(ids)

    def delete_collection(self, collection_name: str) -> bool:
        safe_name = sanitize_collection_name(collection_name)
        try:
            self._client.delete_collection(name=safe_name)
            return True
        except Exception:
            return False

    def collection_count(self, collection_name: str) -> int:
        safe_name = sanitize_collection_name(collection_name)
        try:
            collection = self._client.get_collection(name=safe_name)
            return collection.count()
        except Exception:
            return 0
