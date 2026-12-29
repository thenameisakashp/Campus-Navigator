"""Audit Service for Phase 6.7 - Audit Logging & Administrative Activity Monitoring.

Centralized service for recording audit log entries across the platform.
Provides functions for logging auth events, user activities, campus activities,
building activities, verification events, and generic actions.

All audit logging follows append-only semantics: records are never modified
or deleted through API endpoints. Audit logging failures must not expose
sensitive information or create misleading records.
"""

from flask import request
from backend.app import db
from backend.app.models.audit import AuditLog, create_audit_log
from backend.app.models.user import User


def _get_client_info():
    """Extract client metadata from the current Flask request.

    Returns:
        dict: ip_address, user_agent, request_method, request_path.
        Missing values default to None.
    """
    if not request:
        return {
            'ip_address': None,
            'user_agent': None,
            'request_method': None,
            'request_path': None,
        }
    return {
        'ip_address': request.remote_addr,
        'user_agent': request.headers.get('User-Agent') if request.headers else None,
        'request_method': request.method,
        'request_path': request.full_path,
    }


def _redact_sensitive(data):
    """Remove sensitive fields from a dictionary before storing in audit logs.

    Never store passwords, access tokens, refresh tokens, secret keys, or
    credentials in audit logs.

    Args:
        data: dict or None — raw values to redact.

    Returns:
        dict or None: a new dict with sensitive keys removed / redacted.
    """
    if data is None:
        return None
    if not isinstance(data, dict):
        return None
    sensitive_keys = {
        'password', 'password_hash', 'password_confirmation',
        'access_token', 'refresh_token', 'token', 'secret_key',
        'secret', 'credentials', 'api_key', 'client_secret',
    }
    redacted = {}
    for key, value in data.items():
        lk = key.lower()
        if lk in sensitive_keys or 'token' in lk or 'password' in lk or 'secret' in lk:
            redacted[key] = '[REDACTED]'
        else:
            redacted[key] = value
    return redacted


def log_action(
    action,
    entity_type,
    entity_id=None,
    description="",
    old_values=None,
    new_values=None,
    status="SUCCESS",
    user_id=None,
    campus_id=None,
    ip_address=None,
    user_agent=None,
    request_method=None,
    request_path=None,
):
    """Create a generic audit log entry.

    Args:
        action: The action performed (e.g., 'CREATE', 'LOGIN', 'UPDATE').
        entity_type: Type of entity affected (e.g., 'USER', 'CAMPUS').
        entity_id: ID of the affected entity.
        description: Human-readable description.
        old_values: JSON-compatible dict of prior values (will be redacted).
        new_values: JSON-compatible dict of new values (will be redacted).
        status: Status of the action ('SUCCESS', 'FAILURE', 'PENDING').
        user_id: User responsible (optional).
        campus_id: Campus context (optional).
        ip_address: IP address (optional, pulled from request if not provided).
        user_agent: Client user agent (optional, pulled from request).
        request_method: HTTP method (optional, pulled from request).
        request_path: Request path (optional, pulled from request).

    Returns:
        AuditLog: The created audit log entry, or None on failure.
    """
    try:
        client = _get_client_info()
        entry = create_audit_log(
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            description=description,
            old_values=_redact_sensitive(old_values),
            new_values=_redact_sensitive(new_values),
            status=status,
            ip_address=ip_address or client['ip_address'],
            user_agent=user_agent or client['user_agent'],
            request_method=request_method or client['request_method'],
            request_path=request_path or client['request_path'],
            user_id=user_id,
            campus_id=campus_id,
        )
        db.session.add(entry)
        return entry
    except Exception:
        # Audit logging failures must not break the calling operation
        # or expose sensitive information. Roll back the partial audit record.
        try:
            db.session.rollback()
        except Exception:
            pass
        return None


def log_authentication_event(action, user=None, user_id=None, campus_id=None,
                             status="SUCCESS", description="",
                             old_values=None, new_values=None,
                             ip_address=None, user_agent=None,
                             request_method=None, request_path=None,
                             entity_type="USER"):
    """Log an authentication-related event.

    Args:
        action: Auth action name (e.g., 'AUTH_LOGIN', 'AUTH_LOGIN_FAILED',
            'AUTH_LOGOUT', 'AUTH_TOKEN_REFRESH', 'AUTH_PASSWORD_RESET').
        user: User object (optional).
        user_id: User ID (optional, derived from user if not given).
        campus_id: Campus context (optional).
        status: Event status ('SUCCESS' or 'FAILURE').
        description: Human-readable description.
        old_values: Redacted prior values.
        new_values: Redacted new values.
        ip_address, user_agent, request_method, request_path: request metadata.

    Returns:
        AuditLog: The created audit log entry, or None on failure.
    """
    if user is not None and user_id is None:
        try:
            user_id = user.id
        except Exception:
            user_id = None
    return log_action(
        action=action,
        entity_type=entity_type,
        entity_id=user_id,
        description=description,
        old_values=old_values,
        new_values=new_values,
        status=status,
        user_id=user_id,
        campus_id=campus_id,
        ip_address=ip_address,
        user_agent=user_agent,
        request_method=request_method,
        request_path=request_path,
    )


def log_user_activity(action, user, target_user=None, campus_id=None,
                      status="SUCCESS", description="",
                      old_values=None, new_values=None,
                      ip_address=None, user_agent=None,
                      request_method=None, request_path=None,
                      entity_type="USER"):
    """Log a user management activity (create, update, role change, delete, toggle).

    Args:
        action: The action performed.
        user: User performing the action.
        target_user: User being acted upon (for entity_id).
        campus_id: Campus context.
        status: Event status.
        description: Human-readable description.
        old_values: Redacted prior values of the target user.
        new_values: Redacted new values of the target user.
        ip_address, user_agent, request_method, request_path: request metadata.

    Returns:
        AuditLog: The created audit log entry, or None on failure.
    """
    actor_id = user.id if user else None
    target_id = target_user.id if target_user else None
    return log_action(
        action=action,
        entity_type=entity_type,
        entity_id=target_id,
        description=description,
        old_values=old_values,
        new_values=new_values,
        status=status,
        user_id=actor_id,
        campus_id=campus_id,
        ip_address=ip_address,
        user_agent=user_agent,
        request_method=request_method,
        request_path=request_path,
    )


def log_campus_activity(action, campus=None, user=None, campus_id=None,
                        status="SUCCESS", description="",
                        old_values=None, new_values=None,
                        ip_address=None, user_agent=None,
                        request_method=None, request_path=None,
                        entity_type="CAMPUS"):
    """Log a campus management activity (create, update, delete).

    Args:
        action: The action performed.
        campus: Campus object (optional; for entity_id and default campus_id).
        user: User performing the action.
        campus_id: Campus context (derived from campus if not given).
        status: Event status.
        description: Human-readable description.
        old_values: Redacted prior values.
        new_values: Redacted new values.
        ip_address, user_agent, request_method, request_path: request metadata.

    Returns:
        AuditLog: The created audit log entry, or None on failure.
    """
    actor_id = user.id if user else None
    target_id = campus.id if campus else None
    if campus_id is None and campus is not None:
        try:
            campus_id = campus.id
        except Exception:
            campus_id = None
    return log_action(
        action=action,
        entity_type=entity_type,
        entity_id=target_id,
        description=description,
        old_values=old_values,
        new_values=new_values,
        status=status,
        user_id=actor_id,
        campus_id=campus_id,
        ip_address=ip_address,
        user_agent=user_agent,
        request_method=request_method,
        request_path=request_path,
    )


def log_building_activity(action, building, user=None, campus_id=None,
                          status="SUCCESS", description="",
                          old_values=None, new_values=None,
                          ip_address=None, user_agent=None,
                          request_method=None, request_path=None,
                          entity_type="BUILDING"):
    """Log a building management activity (create, update, delete, verify).

    Args:
        action: The action performed.
        building: Building object (for entity_id and default campus_id).
        user: User performing the action.
        campus_id: Campus context (derived from building if not given).
        status: Event status.
        description: Human-readable description.
        old_values: Redacted prior values.
        new_values: Redacted new values.
        ip_address, user_agent, request_method, request_path: request metadata.

    Returns:
        AuditLog: The created audit log entry, or None on failure.
    """
    actor_id = user.id if user else None
    target_id = building.id if building else None
    if campus_id is None and building is not None:
        try:
            campus_id = building.campus_id
        except Exception:
            campus_id = None
    return log_action(
        action=action,
        entity_type=entity_type,
        entity_id=target_id,
        description=description,
        old_values=old_values,
        new_values=new_values,
        status=status,
        user_id=actor_id,
        campus_id=campus_id,
        ip_address=ip_address,
        user_agent=user_agent,
        request_method=request_method,
        request_path=request_path,
    )


def log_verification_activity(action, entity_type, entity_id, user=None,
                              campus_id=None, status="SUCCESS",
                              description="", old_values=None, new_values=None,
                              ip_address=None, user_agent=None,
                              request_method=None, request_path=None):
    """Log a verification workflow event (building/facility verification).

    Args:
        action: The verification action (e.g., 'VERIFY', 'REJECT_VERIFICATION').
        entity_type: Type of entity being verified (e.g., 'BUILDING', 'FACILITY').
        entity_id: ID of the entity being verified.
        user: User performing the verification.
        campus_id: Campus context.
        status: Event status.
        description: Human-readable description.
        old_values: Redacted prior values.
        new_values: Redacted new values.
        ip_address, user_agent, request_method, request_path: request metadata.

    Returns:
        AuditLog: The created audit log entry, or None on failure.
    """
    actor_id = user.id if user else None
    return log_action(
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        description=description,
        old_values=old_values,
        new_values=new_values,
        status=status,
        user_id=actor_id,
        campus_id=campus_id,
        ip_address=ip_address,
        user_agent=user_agent,
        request_method=request_method,
        request_path=request_path,
    )


def commit_audit():
    """Commit any pending audit log entries to the database.

    Called after the business operation commits successfully. Audit commits are
    consistent with the business operation: if the operation rolled back, the
    audit records added to the same session should also be rolled back by the
    caller before calling this function.

    Returns:
        bool: True if commit succeeded, False otherwise.
    """
    try:
        db.session.commit()
        return True
    except Exception:
        try:
            db.session.rollback()
        except Exception:
            pass
        return False