"""Input validation helpers for Flask API endpoints."""

import re
from datetime import datetime

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")
PHONE_RE = re.compile(r"^[0-9+\-\s]{7,15}$")
USN_RE = re.compile(r"^[A-Za-z0-9]{4,15}$")
COURSE_CODE_RE = re.compile(r"^[A-Za-z0-9\-]{2,10}$")


def clean_str(value, max_len=None):
    """Trim string input; return None for empty/None."""
    if value is None:
        return None
    text = str(value).strip()
    if not text:
        return None
    if max_len is not None and len(text) > max_len:
        return text[:max_len]
    return text


def require_non_empty(data, fields):
    """Verify all required fields are present and non-empty."""
    missing = []
    for field in fields:
        val = data.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
    if missing:
        return f"Missing required field(s): {', '.join(missing)}."
    return None


def is_valid_email(email):
    return bool(email and len(email) <= 50 and EMAIL_RE.match(email.strip()))


def is_valid_phone(phone):
    return bool(phone and PHONE_RE.match(str(phone).strip()))


def is_valid_usn(usn):
    return bool(usn and USN_RE.match(str(usn).strip()))


def is_valid_course_code(code):
    return bool(code and COURSE_CODE_RE.match(str(code).strip()))


def parse_int(value, field_name, min_val=None, max_val=None):
    """Parse an integer safely and check inclusive bounds."""
    try:
        num = int(value)
    except (TypeError, ValueError):
        return None, f"{field_name} must be a valid integer."
    if min_val is not None and num < min_val:
        return None, f"{field_name} must be at least {min_val}."
    if max_val is not None and num > max_val:
        return None, f"{field_name} must not exceed {max_val}."
    return num, None


def parse_date_iso(value, field_name="Attendance_Date"):
    """Validate YYYY-MM-DD date format."""
    if not value or not isinstance(value, str):
        return None, f"{field_name} must be a YYYY-MM-DD date string."
    try:
        dt = datetime.strptime(value.strip(), "%Y-%m-%d").date()
        return dt.isoformat(), None
    except ValueError:
        return None, f"{field_name} must match YYYY-MM-DD format."
