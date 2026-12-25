from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Service
    app_name: str = "OmniAI RAG Service"
    log_level: str = "INFO"
    internal_api_secret: str = ""
    allowed_origins: str = "http://localhost:5000"

    # Gemini API
    google_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"
    gemini_embedding_model: str = "models/text-embedding-004"
    gemini_temperature: float = 0.15
    gemini_max_output_tokens: int = 1024

    # Vector Database (ChromaDB)
    chroma_persist_dir: str = "./chroma_data"

    # RAG Parameters (configurable, never hardcoded in pipelines)
    chunk_size: int = 900
    chunk_overlap: int = 150
    retrieval_top_k: int = 6
    relevance_threshold: float = 0.35
    max_context_chunks: int = 5
    max_history_turns: int = 6

    # Web Ingestion & SSRF Limits
    max_crawl_depth: int = 2
    max_crawl_pages: int = 12
    max_page_size_bytes: int = 2 * 1024 * 1024  # 2 MB per page
    request_timeout_seconds: int = 15
    max_redirects: int = 5
    crawler_user_agent: str = "OmniAI-PolicyBot/1.0 (+https://omniai.app/bot)"
    respect_robots_txt: bool = True

    # Document Upload Limits
    max_document_bytes: int = 10 * 1024 * 1024  # 10 MB

    @property
    def allowed_origins_list(self) -> List[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]

    @property
    def gemini_configured(self) -> bool:
        return bool(self.google_api_key and not self.google_api_key.startswith("your-"))


@lru_cache
def get_settings() -> Settings:
    return Settings()
