"""AuditLog model for Phase 6.7 - Audit Logging & Administrative Activity Monitoring."""

from datetime import datetime, timezone

from backend.app import db


class AuditLog(db.Model):
    """Model representing an audit log entry for system activities.

    Records important activities across the platform in a centralized,
    secure, searchable, and tamper-resistant audit logging system.

    Attributes:
        id: Primary key.
        user_id: Foreign key to user (nullable for anonymous/system events).
        campus_id: Foreign key to campus (nullable where appropriate).
        action: The action that was performed (e.g., 'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT').
        entity_type: The type of entity affected (e.g., 'USER', 'CAMPUS', 'BUILDING', 'FLOOR', 'ROOM', 'FACILITY', 'DEPARTMENT').
        entity_id: The ID of the entity affected (nullable for system-wide events).
        description: Human-readable description of the action.
        old_values: JSON-compatible dictionary of values before the change (nullable).
        new_values: JSON-compatible dictionary of values after the change (nullable).
        status: Status of the action (e.g., 'SUCCESS', 'FAILURE', 'PENDING').
        ip_address: IP address of the request origin.
        user_agent: User agent string of the client.
        request_method: HTTP method used (e.g., 'GET', 'POST', 'PUT', 'DELETE').
        request_path: Request path or URL path.
        created_at: Timestamp when the audit record was created.
    """

    __tablename__ = "audit_logs"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    campus_id = db.Column(
        db.Integer,
        db.ForeignKey("campuses.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    action = db.Column(db.String(50), nullable=False)
    entity_type = db.Column(db.String(50), nullable=False)
    entity_id = db.Column(db.Integer, nullable=True)
    description = db.Column(db.Text, nullable=False)
    old_values = db.Column(db.JSON, nullable=True)
    new_values = db.Column(db.JSON, nullable=True)
    status = db.Column(db.String(20), nullable=False, default="SUCCESS")
    ip_address = db.Column(db.String(45), nullable=True)
    user_agent = db.Column(db.String(500), nullable=True)
    request_method = db.Column(db.String(10), nullable=True)
    request_path = db.Column(db.String(500), nullable=True)
    created_at = db.Column(
        db.DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        index=True,
    )

    # Relationships
    user = db.relationship("User", foreign_keys=[user_id], backref="audit_logs")
    campus = db.relationship("Campus", foreign_keys=[campus_id], backref="audit_logs")

    def to_dict(self):
        """Convert the audit log to a dictionary representation.

        Returns:
            dict: A dictionary with all field values, with datetime formatted as ISO string.
        """
        result = {
            "id": self.id,
            "user_id": self.user_id,
            "campus_id": self.campus_id,
            "action": self.action,
            "entity_type": self.entity_type,
            "entity_id": self.entity_id,
            "description": self.description,
            "old_values": self.old_values,
            "new_values": self.new_values,
            "status": self.status,
            "ip_address": self.ip_address,
            "user_agent": self.user_agent,
            "request_method": self.request_method,
            "request_path": self.request_path,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        return result

    @property
    def is_system_event(self):
        """Check if this is a system-level event (no user or campus context).

        Returns:
            bool: True if both user_id and campus_id are None.
        """
        return self.user_id is None and self.campus_id is None

    @property
    def is_auth_event(self):
        """Check if this is an authentication-related event.

        Returns:
            bool: True if action starts with 'AUTH_'.
        """
        return self.action.startswith("AUTH_")

    @property
    def is_modification(self):
        """Check if this event involved a modification (CREATE/UPDATE/DELETE).

        Returns:
            bool: True for create, update, or delete actions.
        """
        return self.action.upper() in {"CREATE", "UPDATE", "DELETE"}


# Helper function to create audit log entries easily
def create_audit_log(
    action,
    entity_type,
    entity_id=None,
    description="",
    old_values=None,
    new_values=None,
    status="SUCCESS",
    ip_address=None,
    user_agent=None,
    request_method=None,
    request_path=None,
    user_id=None,
    campus_id=None,
):
    """Create a new audit log entry.

    Args:
        action: The action that was performed.
        entity_type: The type of entity affected.
        entity_id: The ID of the entity affected (optional).
        description: Human-readable description of the action.
        old_values: JSON-compatible dict of values before the change (optional).
        new_values: JSON-compatible dict of values after the change (optional).
        status: Status of the action (default 'SUCCESS').
        ip_address: IP address of the request origin (optional).
        user_agent: User agent string of the client (optional).
        request_method: HTTP method used (optional).
        request_path: Request path or URL path (optional).
        user_id: User ID responsible for the action (optional).
        campus_id: Campus ID context (optional).

    Returns:
        AuditLog: The newly created audit log instance.
    """
    log_entry = AuditLog(
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        description=description,
        old_values=old_values,
        new_values=new_values,
        status=status,
        ip_address=ip_address,
        user_agent=user_agent,
        request_method=request_method,
        request_path=request_path,
        user_id=user_id,
        campus_id=campus_id,
    )
    db.session.add(log_entry)
    return log_entry