"""Application configuration loaded from environment variables."""

import os
from datetime import timedelta
from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))


def _parse_origins():
    raw = os.environ.get("FRONTEND_ORIGINS") or os.environ.get(
        "FRONTEND_ORIGIN", "http://localhost:5173"
    )
    origins = [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]
    if "http://127.0.0.1:5173" not in origins and os.environ.get("FLASK_ENV", "development") != "production":
        origins.append("http://127.0.0.1:5173")
    return origins


class Config:
    """Central configuration for Flask, session security, CORS, and MySQL."""

    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-insecure-fallback-change-in-env")
    FLASK_ENV = os.environ.get("FLASK_ENV", "development")
    FLASK_DEBUG = os.environ.get("FLASK_DEBUG", "0") == "1"
    FLASK_PORT = int(os.environ.get("PORT") or os.environ.get("FLASK_PORT", "5000"))

    FRONTEND_ORIGIN = os.environ.get("FRONTEND_ORIGIN", "http://localhost:5173")
    FRONTEND_ORIGINS = _parse_origins()

    DB_HOST = os.environ.get("DB_HOST", "127.0.0.1")
    DB_PORT = int(os.environ.get("DB_PORT", "3306"))
    DB_USER = os.environ.get("DB_USER", "dbms_app_user")
    DB_PASSWORD = os.environ.get("DB_PASSWORD", "")
    DB_NAME = os.environ.get("DB_NAME", "student_attendance_management")
    DB_SSL_MODE = os.environ.get("DB_SSL_MODE", "")
    DB_SSL_CA = os.environ.get("DB_SSL_CA", "")
    DB_SSL_CA_PEM = os.environ.get("DB_SSL_CA_PEM", "")

    ALLOW_STUDENT_REGISTRATION = (
        os.environ.get("ALLOW_STUDENT_REGISTRATION", "true").lower() == "true"
    )

    # Session cookie security settings
    # For cross-domain HTTPS (e.g. Vercel frontend + Render backend), set:
    #   SESSION_COOKIE_SAMESITE=None and SESSION_COOKIE_SECURE=true
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = os.environ.get(
        "SESSION_COOKIE_SAMESITE",
        "None" if FLASK_ENV == "production" else "Lax",
    )
    SESSION_COOKIE_SECURE = (
        FLASK_ENV == "production"
        or os.environ.get("SESSION_COOKIE_SECURE", "false").lower() == "true"
    )
    PERMANENT_SESSION_LIFETIME = timedelta(hours=8)
