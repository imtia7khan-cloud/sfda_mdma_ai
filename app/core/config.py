import os
from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "sfda_mdma_ai"
    environment: str = "local"
    debug: bool = False
    api_prefix: str = "/api"

    secret_key: str = Field(default="change-this-secret-in-production", min_length=16)
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440
    backend_cors_origins: str = "http://localhost:3000,http://localhost:8000,http://127.0.0.1:8001"

    database_url: str = Field(default="postgresql+asyncpg://sfda:sfda_password@localhost:5432/sfda_mdma")
    sync_database_url: str = Field(default="postgresql+psycopg://sfda:sfda_password@localhost:5432/sfda_mdma")
    redis_url: str = "redis://localhost:6379/0"
    celery_broker_url: str = "redis://localhost:6379/1"
    celery_result_backend: str = "redis://localhost:6379/2"

    max_upload_size_mb: int = 50
    seed_on_startup: bool = True

    admin_email: str = "admin@sfda-mdma.com"
    admin_password: str = "admin"
    admin_username: str = "admin"

    openai_api_key: str | None = None
    xai_api_key: str | None = None
    openrouter_api_key: str | None = None
    openrouter_model: str = "openrouter/free"
    openrouter_embedding_model: str = "openai/text-embedding-3-small"
    openrouter_embedding_dimensions: int = 1536
    openrouter_app_name: str = "Study Buddy"
    openrouter_site_url: str = ""
    ai_request_timeout_seconds: int = 45

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024

    @property
    def storage_path(self) -> Path:
        return Path.home() / "Documents" / "SFDA" / "MDMA Applications"

    @property
    def cors_origins(self) -> list[str]:
        return [item.strip() for item in self.backend_cors_origins.split(",") if item.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
