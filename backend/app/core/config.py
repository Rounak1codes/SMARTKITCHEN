import secrets
import warnings
from pathlib import Path
from typing import Annotated, Literal, Optional

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]

# Keys that have been published in this repository's history. They must never
# sign tokens on a real deployment.
_KNOWN_PUBLIC_KEYS = {
    "kitcheniq-super-secret-jwt-key-bmsitm-csbs-2026-2027",
    "change-me",
}


class Settings(BaseSettings):
    """All runtime configuration. Values come from environment variables or the
    project-root .env file; see .env.example for the full list."""

    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",  # tolerate unrelated keys (e.g. INITIAL_ADMIN_*) in .env
    )

    ENVIRONMENT: Literal["development", "test", "production"] = "development"

    PROJECT_NAME: str = "KitchenIQ"
    API_V1_STR: str = "/api/v1"

    # Auth
    SECRET_KEY: str = ""
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 12  # one kitchen shift

    # Database
    DATABASE_URL: str = "sqlite:///./kitcheniq.db"

    # Comma-separated list of extra browser origins allowed to call the API,
    # e.g. "https://app.example.com,https://admin.example.com".
    CORS_ORIGINS: Annotated[list[str], NoDecode] = []

    # Load the demo kitchen (sample items, batches and demo logins) into an empty
    # database on startup. Defaults to on in development, off everywhere else.
    SEED_DEMO_DATA: Optional[bool] = None

    # Default operational parameters
    DEFAULT_LEAD_TIME_DAYS: int = 2
    EXPIRY_ALERT_DAYS: int = 7
    EXPIRY_CRITICAL_DAYS: int = 3

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def _split_origins(cls, value):
        if isinstance(value, str):
            return [o.strip().rstrip("/") for o in value.split(",") if o.strip()]
        return value

    @model_validator(mode="after")
    def _check_secret_key(self):
        weak = (
            not self.SECRET_KEY
            or self.SECRET_KEY in _KNOWN_PUBLIC_KEYS
            or len(self.SECRET_KEY) < 32
        )
        if weak and self.is_production:
            raise ValueError(
                "SECRET_KEY must be set to a private random value of at least 32 "
                "characters in production. Generate one with: "
                "python -c \"import secrets; print(secrets.token_urlsafe(48))\""
            )
        if not self.SECRET_KEY:
            # Dev/test only: a throwaway key means sessions end when the server restarts.
            self.SECRET_KEY = secrets.token_urlsafe(48)
            warnings.warn("SECRET_KEY is not set; using a temporary random key.", stacklevel=2)
        elif weak:
            warnings.warn("SECRET_KEY is weak or publicly known. Never use it outside local development.", stacklevel=2)
        return self

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"

    @property
    def seed_demo_data(self) -> bool:
        if self.SEED_DEMO_DATA is not None:
            return self.SEED_DEMO_DATA
        return self.ENVIRONMENT == "development"


settings = Settings()
