"""Centralised configuration. Read once at import-time from env."""
from __future__ import annotations
import os
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")


def _bool(name: str, default: str = "0") -> bool:
    return os.environ.get(name, default).strip().lower() in {"1", "true", "yes", "on"}


class Settings:
    # Mongo
    MONGO_URL: str = os.environ["MONGO_URL"]
    DB_NAME: str = os.environ["DB_NAME"]

    # Auth (JWT)
    JWT_SECRET: str = os.environ.get("JWT_SECRET", "dev-secret")
    JWT_ALGORITHM: str = os.environ.get("JWT_ALGORITHM", "HS256")
    JWT_EXPIRY_HOURS: int = int(os.environ.get("JWT_EXPIRY_HOURS", "168"))

    # Session cookie. Auth tokens are issued as HttpOnly cookies so they
    # cannot be read by JS (XSS-resistant). The Authorization header path
    # is still accepted (for curl / tests / programmatic clients).
    COOKIE_NAME: str = os.environ.get("AUTH_COOKIE_NAME", "codeos_token")
    COOKIE_SECURE: bool = _bool("AUTH_COOKIE_SECURE", "0")
    COOKIE_SAMESITE: str = os.environ.get("AUTH_COOKIE_SAMESITE", "lax").lower()
    COOKIE_DOMAIN: str | None = os.environ.get("AUTH_COOKIE_DOMAIN") or None

    # LLM (Gemini via google-genai). The legacy `EMERGENT_LLM_KEY` name is
    # still read for backwards compatibility with existing .env files but
    # `GEMINI_API_KEY` is the canonical variable going forward.
    GEMINI_API_KEY: str = (
        os.environ.get("GEMINI_API_KEY")
        or os.environ.get("EMERGENT_LLM_KEY")
        or ""
    )
    # Kept for source compatibility with code that still imports
    # `settings.EMERGENT_LLM_KEY`.
    EMERGENT_LLM_KEY: str = GEMINI_API_KEY
    LLM_PROVIDER: str = os.environ.get("LLM_PROVIDER", "gemini")
    LLM_MODEL: str = os.environ.get("LLM_MODEL") or os.environ.get(
        "GEMINI_MODEL", "gemini-2.5-pro"
    )

    # Google OAuth (placeholder — populated when user provides creds)
    GOOGLE_CLIENT_ID: str = os.environ.get("GOOGLE_CLIENT_ID", "")
    GOOGLE_CLIENT_SECRET: str = os.environ.get("GOOGLE_CLIENT_SECRET", "")
    GOOGLE_OAUTH_REDIRECT_URI: str = os.environ.get(
        "GOOGLE_OAUTH_REDIRECT_URI",
        "http://localhost:8001/api/auth/google/callback",
    )

    # Storage
    STORAGE_PATH: str = os.environ.get("STORAGE_PATH", str(ROOT / "uploads"))

    # CORS
    CORS_ORIGINS: list[str] = [
        o.strip() for o in os.environ.get("CORS_ORIGINS", "*").split(",") if o.strip()
    ] or ["*"]


settings = Settings()
Path(settings.STORAGE_PATH).mkdir(parents=True, exist_ok=True)
