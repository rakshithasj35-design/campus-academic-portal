"""WSGI entrypoint for Gunicorn in production."""

from app import app

__all__ = ["app"]
