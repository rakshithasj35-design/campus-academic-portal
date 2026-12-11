"""Session authentication and role-based authorization middleware."""

from functools import wraps
from flask import g, jsonify, session
import database as db


def load_authenticated_user():
    """Fetch current user from DB based on Flask session, verifying active status."""
    user_id = session.get("user_id")
    if not user_id:
        return None
    user = db.fetch_one(
        """
        SELECT User_ID, Username, Role, Related_ID, Account_Status, Created_At
        FROM USERS
        WHERE User_ID = %s
        """,
        (user_id,),
    )
    if not user or user["Account_Status"] != "Active":
        session.clear()
        return None
    return user


def login_required(fn):
    """Decorator ensuring an active authenticated session exists."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = load_authenticated_user()
        if not user:
            return jsonify({"error": "Authentication required."}), 401
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def role_required(*allowed_roles):
    """Decorator enforcing both authentication and role membership."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = load_authenticated_user()
            if not user:
                return jsonify({"error": "Authentication required."}), 401
            if user["Role"] not in allowed_roles:
                return jsonify(
                    {
                        "error": (
                            f"Access forbidden. Required role: {', '.join(allowed_roles)}."
                        )
                    }
                ), 403
            g.current_user = user
            return fn(*args, **kwargs)

        return wrapper

    return decorator
