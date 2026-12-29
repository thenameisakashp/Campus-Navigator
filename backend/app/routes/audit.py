"""Audit logging routes for Phase 6.7 - Audit Logging & Administrative Activity Monitoring.

Endpoints:
    GET  /api/admin/audit-logs/          - List audit logs with pagination/search/filtering
    GET  /api/admin/audit-logs/<id>      - Get a single audit log entry
    GET  /api/admin/audit-logs/stats     - Summary statistics
    GET  /api/admin/audit-logs/export    - Export (CSV / xlsx / pdf)

RBAC:
    Super Admin: system-wide access to all audit logs.
    Admin: campus-scoped access (via managed_campuses / campus_admins).
    Student / Faculty: 403 for all audit endpoints.

Append-only: no endpoints for modifying or deleting audit records.
"""

from flask import Blueprint, jsonify, request, make_response
from flask_jwt_extended import jwt_required, get_jwt_identity
from backend.app import db
from backend.app.models.user import User
from backend.app.models.audit import AuditLog
from backend.app.routes.auth import role_required
from datetime import datetime, timedelta
from sqlalchemy import or_, func

audit_bp = Blueprint('audit', __name__)


def _parse_dates():
    start = request.args.get('start_date')
    end = request.args.get('end_date')
    start_dt = datetime.strptime(start, '%Y-%m-%d') if start else None
    end_dt = datetime.strptime(end, '%Y-%m-%d') + timedelta(days=1) if end else None
    return start_dt, end_dt


def _campus_filter(current_user):
    """Return a list of campus IDs the user may see, or None for system-wide."""
    if current_user.role.name == 'Super Admin':
        return None
    if current_user.role.name == 'Admin':
        return [c.id for c in current_user.managed_campuses.all()]
    return []


def _apply_filters(q, current_user):
    """Apply RBAC campus scoping, search, and filters to a query."""
    cf = _campus_filter(current_user)
    if cf is not None:
        q = q.filter(AuditLog.campus_id.in_(cf))

    # Search across action, entity_type, description, request_path
    search = request.args.get('search')
    if search:
        like = f'%{search}%'
        q = q.filter(or_(
            AuditLog.action.ilike(like),
            AuditLog.entity_type.ilike(like),
            AuditLog.description.ilike(like),
            AuditLog.request_path.ilike(like),
        ))

    # Filters
    action = request.args.get('action')
    if action:
        q = q.filter(AuditLog.action == action)

    entity_type = request.args.get('entity_type')
    if entity_type:
        q = q.filter(AuditLog.entity_type == entity_type)

    status = request.args.get('status')
    if status:
        q = q.filter(AuditLog.status == status)

    user_id = request.args.get('user_id', type=int)
    if user_id is not None:
        q = q.filter(AuditLog.user_id == user_id)

    campus_id = request.args.get('campus_id', type=int)
    if campus_id is not None:
        q = q.filter(AuditLog.campus_id == campus_id)

    entity_id = request.args.get('entity_id', type=int)
    if entity_id is not None:
        q = q.filter(AuditLog.entity_id == entity_id)

    start_dt, end_dt = _parse_dates()
    if start_dt:
        q = q.filter(AuditLog.created_at >= start_dt)
    if end_dt:
        q = q.filter(AuditLog.created_at < end_dt)

    return q


@audit_bp.route('/admin/audit-logs/', methods=['GET'])
@role_required(['Admin', 'Super Admin'])
def list_audit_logs():
    """List audit logs with pagination, search, and filtering.

    Query params:
        page, per_page, search, action, entity_type, status,
        user_id, campus_id, entity_id, start_date, end_date.

    Returns paginated JSON with audit log entries.
    """
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not current_user:
        return jsonify({"msg": "Forbidden"}), 403

    page = request.args.get('page', 1, type=int)
    per_page = min(request.args.get('per_page', 20, type=int), 100)

    q = _apply_filters(AuditLog.query, current_user)
    q = q.order_by(AuditLog.created_at.desc())
    pagination = q.paginate(page=page, per_page=per_page, error_out=False)

    return jsonify({
        'audit_logs': [log.to_dict() for log in pagination.items],
        'total': pagination.total,
        'page': page,
        'per_page': per_page,
        'pages': pagination.pages,
    }), 200


@audit_bp.route('/admin/audit-logs/<int:log_id>', methods=['GET'])
@role_required(['Admin', 'Super Admin'])
def get_audit_log(log_id):
    """Get a single audit log entry by ID."""
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not current_user:
        return jsonify({"msg": "Forbidden"}), 403

    log = AuditLog.query.get(log_id)
    if not log:
        return jsonify({"msg": "Audit log not found"}), 404

    cf = _campus_filter(current_user)
    if cf is not None and log.campus_id not in cf:
        return jsonify({"msg": "Forbidden"}), 403

    return jsonify(log.to_dict()), 200


@audit_bp.route('/admin/audit-logs/stats', methods=['GET'])
@role_required(['Admin', 'Super Admin'])
def audit_stats():
    """Return summary statistics for audit logs."""
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not current_user:
        return jsonify({"msg": "Forbidden"}), 403

    q = _apply_filters(AuditLog.query, current_user)
    subq = q.subquery()

    total = q.count()

    # Status counts
    status_counts = {}
    for st, cnt in db.session.query(subq.c.status, func.count(subq.c.id)) \
            .group_by(subq.c.status).all():
        status_counts[st] = cnt

    # Action counts
    action_counts = {}
    for act, cnt in db.session.query(subq.c.action, func.count(subq.c.id)) \
            .group_by(subq.c.action).all():
        action_counts[act] = cnt

    # Entity type counts
    entity_counts = {}
    for et, cnt in db.session.query(subq.c.entity_type, func.count(subq.c.id)) \
            .group_by(subq.c.entity_type).all():
        entity_counts[et] = cnt

    # Recent activity (last 7 days)
    since = datetime.utcnow() - timedelta(days=7)
    recent_q = _apply_filters(AuditLog.query, current_user).filter(AuditLog.created_at >= since)
    recent_count = recent_q.count()

    return jsonify({
        'total': total,
        'status_counts': status_counts,
        'action_counts': action_counts,
        'entity_type_counts': entity_counts,
        'recent_count_7d': recent_count,
    }), 200


@audit_bp.route('/admin/audit-logs/export', methods=['GET'])
@role_required(['Admin', 'Super Admin'])
def export_audit_logs():
    """Export audit logs as CSV, xlsx, or pdf.

    Query params: format (csv|xlsx|pdf), plus all list filters.
    """
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not current_user:
        return jsonify({"msg": "Forbidden"}), 403

    fmt = request.args.get('format', 'csv').lower()
    report_type = request.args.get('report_type', 'audit_logs')

    q = _apply_filters(AuditLog.query, current_user).order_by(AuditLog.created_at.desc())
    logs = q.all()

    if fmt == 'csv':
        lines = ['Id,UserId,CampusId,Action,EntityType,EntityId,Description,OldValues,NewValues,Status,IpAddress,UserAgent,RequestMethod,RequestPath,CreatedAt']
        for log in logs:
            def esc(val):
                if val is None:
                    return ''
                s = str(val)
                if ',' in s or '"' in s or '\n' in s:
                    return '"' + s.replace('"', '""') + '"'
                return s
            lines.append(','.join([
                esc(log.id), esc(log.user_id), esc(log.campus_id),
                esc(log.action), esc(log.entity_type), esc(log.entity_id),
                esc(log.description), esc(log.old_values), esc(log.new_values),
                esc(log.status), esc(log.ip_address), esc(log.user_agent),
                esc(log.request_method), esc(log.request_path),
                esc(log.created_at.isoformat() if log.created_at else ''),
            ]))
        content = '\n'.join(lines)
        resp = make_response(content)
        resp.headers['Content-Type'] = 'text/csv'
        resp.headers['Content-Disposition'] = f'attachment; filename={report_type}.csv'
        return resp

    if fmt == 'xlsx':
        try:
            import openpyxl
        except ImportError:
            return jsonify({'msg': 'openpyxl not available'}), 500
        from io import BytesIO
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = 'Audit Logs'
        ws.append(['Id', 'UserId', 'CampusId', 'Action', 'EntityType', 'EntityId',
                   'Description', 'OldValues', 'NewValues', 'Status', 'IpAddress',
                   'UserAgent', 'RequestMethod', 'RequestPath', 'CreatedAt'])
        for log in logs:
            ws.append([log.id, log.user_id, log.campus_id, log.action, log.entity_type,
                       log.entity_id, log.description, str(log.old_values),
                       str(log.new_values), log.status, log.ip_address,
                       log.user_agent, log.request_method, log.request_path,
                       log.created_at.isoformat() if log.created_at else None])
        buf = BytesIO()
        wb.save(buf)
        buf.seek(0)
        resp = make_response(buf.read())
        resp.headers['Content-Type'] = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        resp.headers['Content-Disposition'] = f'attachment; filename={report_type}.xlsx'
        return resp

    if fmt == 'pdf':
        try:
            from reportlab.lib.pagesizes import letter
            from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph
            from reportlab.lib import colors
            from reportlab.lib.styles import getSampleStyleSheet
        except ImportError:
            return jsonify({'msg': 'reportlab not available'}), 500
        from io import BytesIO
        buf = BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=letter)
        styles = getSampleStyleSheet()
        elements = []
        elements.append(Paragraph('Campus Navigator Audit Log Report', styles['Title']))
        data = [['Id', 'Action', 'EntityType', 'EntityId', 'Description', 'Status', 'CreatedAt']]
        for log in logs:
            data.append([str(log.id), log.action, log.entity_type, str(log.entity_id),
                         log.description, log.status,
                         log.created_at.isoformat() if log.created_at else ''])
        t = Table(data, repeatRows=1)
        t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), colors.grey),
                               ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                               ('GRID', (0, 0), (-1, -1), 0.5, colors.black),
                               ('FONTSIZE', (0, 0), (-1, -1), 7)]))
        elements.append(t)
        doc.build(elements)
        buf.seek(0)
        resp = make_response(buf.read())
        resp.headers['Content-Type'] = 'application/pdf'
        resp.headers['Content-Disposition'] = f'attachment; filename={report_type}.pdf'
        return resp

    return jsonify({'msg': 'Unsupported format'}), 400