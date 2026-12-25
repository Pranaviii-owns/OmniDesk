"""Pydantic request/response schemas for OmniAI RAG service."""

from __future__ import annotations

from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class IngestUrlRequest(BaseModel):
    knowledge_base_id: str = Field(..., min_length=1)
    collection_name: str = Field(..., min_length=3)
    url: str = Field(..., min_length=4, max_length=2048)
    source_document_id: Optional[str] = None
    source_name: Optional[str] = None
    user_id: Optional[str] = None
    organization_id: Optional[str] = None
    sector: Optional[str] = None
    max_pages: Optional[int] = Field(default=None, ge=1, le=25)
    max_depth: Optional[int] = Field(default=None, ge=0, le=3)
    replace_source_id: Optional[str] = None


class IngestFaqItem(BaseModel):
    question: str = Field(..., min_length=2, max_length=1000)
    answer: str = Field(..., min_length=2, max_length=5000)
    category: str = Field(default="General", max_length=120)


class IngestFaqRequest(BaseModel):
    knowledge_base_id: str = Field(..., min_length=1)
    collection_name: str = Field(..., min_length=3)
    source_document_id: str = Field(..., min_length=1)
    source_name: str = Field(default="Manual FAQ")
    user_id: Optional[str] = None
    organization_id: Optional[str] = None
    sector: Optional[str] = None
    faqs: List[IngestFaqItem] = Field(..., min_length=1, max_length=100)


class IngestedPageInfo(BaseModel):
    url: str
    title: str
    content_hash: str
    chunk_count: int


class IngestResponse(BaseModel):
    success: bool
    knowledge_base_id: str
    collection_name: str
    source_document_id: Optional[str] = None
    content_hash: str
    pages_processed: int = 1
    chunks_created: int
    duplicates_skipped: int = 0
    ingested_sources: List[IngestedPageInfo] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., max_length=4000)


class QueryRequest(BaseModel):
    knowledge_base_id: str = Field(..., min_length=1)
    collection_name: str = Field(..., min_length=3)
    query: str = Field(..., min_length=1, max_length=2000)
    language: str = Field(default="English", max_length=60)
    user_id: Optional[str] = None
    organization_id: Optional[str] = None
    agent_name: Optional[str] = Field(default="OmniAI Support Assistant", max_length=120)
    response_tone: Optional[str] = Field(default="professional and helpful", max_length=120)
    fallback_message: Optional[str] = Field(default=None, max_length=500)
    company_name: Optional[str] = Field(default=None, max_length=160)
    conversation_context: List[ChatTurn] = Field(default_factory=list)
    top_k: Optional[int] = Field(default=None, ge=1, le=20)
    relevance_threshold: Optional[float] = Field(default=None, ge=0.0, le=1.0)


class SourceCitation(BaseModel):
    source_document_id: str
    source_name: str
    source_url: Optional[str] = None
    page_number: Optional[int] = None
    excerpt: str
    relevance_score: float


class QueryResponse(BaseModel):
    answer: str
    found_in_sources: bool
    confidence: float
    language: str
    sources: List[SourceCitation] = Field(default_factory=list)
    retrieved_chunks: int
    clarification_needed: bool = False
    warnings: List[str] = Field(default_factory=list)


class DeleteSourceResponse(BaseModel):
    success: bool
    deleted_chunks: int
