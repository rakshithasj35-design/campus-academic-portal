"""MySQL database connection pool and query helper utilities."""

from contextlib import contextmanager
import os
import tempfile
import mysql.connector
from mysql.connector import pooling
from config import Config

_pool = None
_temp_ca_path = None


def _build_ssl_kwargs():
    """Return optional SSL connection parameters for cloud MySQL providers."""
    global _temp_ca_path
    kwargs = {}

    if Config.DB_SSL_CA and os.path.exists(Config.DB_SSL_CA):
        kwargs["ssl_ca"] = Config.DB_SSL_CA
        kwargs["ssl_verify_cert"] = True
    elif Config.DB_SSL_CA_PEM:
        if _temp_ca_path is None or not os.path.exists(_temp_ca_path):
            pem_text = Config.DB_SSL_CA_PEM.replace("\\n", "\n")
            fd, path = tempfile.mkstemp(prefix="mysql_ca_", suffix=".pem")
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                fh.write(pem_text)
            _temp_ca_path = path
        kwargs["ssl_ca"] = _temp_ca_path
        kwargs["ssl_verify_cert"] = True
    elif Config.DB_SSL_MODE.upper() == "REQUIRED":
        kwargs["ssl_disabled"] = False
    return kwargs


def get_pool():
    """Return a lazily initialized MySQL connection pool."""
    global _pool
    if _pool is None:
        pool_kwargs = {
            "pool_name": "student_attendance_pool",
            "pool_size": 10,
            "pool_reset_session": True,
            "host": Config.DB_HOST,
            "port": Config.DB_PORT,
            "user": Config.DB_USER,
            "password": Config.DB_PASSWORD,
            "database": Config.DB_NAME,
            "charset": "utf8mb4",
            "use_unicode": True,
            "autocommit": False,
        }
        pool_kwargs.update(_build_ssl_kwargs())
        _pool = pooling.MySQLConnectionPool(**pool_kwargs)
    return _pool


@contextmanager
def get_db_connection(app_user=None):
    """Context manager yielding a pooled MySQL connection with safe cleanup."""
    conn = get_pool().get_connection()
    try:
        if app_user is not None:
            cur = conn.cursor()
            cur.execute("SET @app_user = %s", (str(app_user),))
            cur.close()
        yield conn
    finally:
        conn.close()


def fetch_all(query, params=None):
    """Execute a parameterized SELECT query and return all rows as dicts."""
    with get_db_connection() as conn:
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(query, params or ())
            return cursor.fetchall()
        finally:
            cursor.close()


def fetch_one(query, params=None):
    """Execute a parameterized SELECT query and return a single row as dict."""
    with get_db_connection() as conn:
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(query, params or ())
            return cursor.fetchone()
        finally:
            cursor.close()


def execute_write(query, params=None, app_user=None):
    """Execute a parameterized INSERT/UPDATE/DELETE query and commit."""
    with get_db_connection(app_user=app_user) as conn:
        cursor = conn.cursor()
        try:
            cursor.execute(query, params or ())
            conn.commit()
            return {"lastrowid": cursor.lastrowid, "rowcount": cursor.rowcount}
        except Exception:
            conn.rollback()
            raise
        finally:
            cursor.close()


def call_procedure(proc_name, args=()):
    """Invoke a MySQL stored procedure and return all result sets as list of lists."""
    with get_db_connection() as conn:
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.callproc(proc_name, args)
            results = []
            for result in cursor.stored_results():
                results.append(result.fetchall())
            conn.commit()
            return results
        except Exception:
            conn.rollback()
            raise
        finally:
            cursor.close()
