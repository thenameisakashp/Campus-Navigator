from flask import Blueprint, jsonify, request, make_response
from flask_jwt_extended import jwt_required, get_jwt_identity
from backend.app import db
from backend.app.models.user import User, Role
from backend.app.models.location import Campus, Building, BuildingFacility
from backend.app.models.analytics import NavigationEvent
from backend.app.routes.auth import role_required
from datetime import datetime, timedelta
from sqlalchemy import func

analytics_bp = Blueprint('analytics', __name__)


def _parse_dates():
    start = request.args.get('start_date')
    end = request.args.get('end_date')
    start_dt = datetime.strptime(start, '%Y-%m-%d') if start else None
    end_dt = datetime.strptime(end, '%Y-%m-%d') + timedelta(days=1) if end else None
    return start_dt, end_dt


def _campus_filter(current_user):
    if current_user.role.name == 'Super Admin':
        return None
    if current_user.role.name == 'Admin':
        return [c.id for c in current_user.managed_campuses.all()]
    return []


def _apply_date(q, col, start_dt, end_dt):
    if start_dt:
        q = q.filter(col >= start_dt)
    if end_dt:
        q = q.filter(col < end_dt)
    return q


@analytics_bp.route('/admin/analytics/overview', methods=['GET'])
@jwt_required()
def analytics_overview():
    current_user = User.query.get(get_jwt_identity())
    if not current_user or current_user.role.name not in ('Super Admin', 'Admin'):
        return jsonify({"msg": "Forbidden"}), 403
    cf = _campus_filter(current_user)
    start_dt, end_dt = _parse_dates()

    # Users
    uq = User.query
    if start_dt or end_dt:
        uq = _apply_date(uq, User.created_at, start_dt, end_dt)
    new_users = uq.count()
    total_users = User.query.count()
    students = User.query.join(Role).filter(Role.name == 'Student').count()
    faculty = User.query.join(Role).filter(Role.name == 'Faculty').count()
    admins = User.query.join(Role).filter(Role.name.in_(['Admin', 'Super Admin'])).count()
    active = User.query.filter_by(is_active=True).count()
    inactive = User.query.filter_by(is_active=False).count()

    # Campuses
    cq = Campus.query
    if cf is not None:
        cq = cq.filter(Campus.id.in_(cf))
    total_campuses = cq.count()
    active_c = cq.filter_by(is_active=True).count()
    inactive_c = cq.filter_by(is_active=False).count()

    # Buildings
    bq = Building.query
    if cf is not None:
        bq = bq.filter(Building.campus_id.in_(cf))
    bq = _apply_date(bq, Building.created_at, start_dt, end_dt)
    total_b = bq.count()
    verified_b = bq.filter_by(verification_status='Verified').count()
    pending_b = bq.filter_by(verification_status='Pending').count()
    rejected_b = bq.filter_by(verification_status='Rejected').count()

    # Facilities
    fq = BuildingFacility.query
    if cf is not None:
        fq = fq.filter(BuildingFacility.campus_id.in_(cf))
    fq = _apply_date(fq, BuildingFacility.created_at, start_dt, end_dt)
    total_f = fq.count()
    verified_f = fq.filter_by(verification_status='Verified').count()
    pending_f = fq.filter_by(verification_status='Pending').count()
    rejected_f = fq.filter_by(verification_status='Rejected').count()

    # Navigation events
    nq = NavigationEvent.query
    if cf is not None:
        nq = nq.filter(NavigationEvent.campus_id.in_(cf))
    nq = _apply_date(nq, NavigationEvent.created_at, start_dt, end_dt)
    total_events = nq.count()

    return jsonify({
        'users': {'total': total_users, 'new': new_users, 'students': students, 'faculty': faculty,
                  'admins': admins, 'active': active, 'inactive': inactive},
        'campuses': {'total': total_campuses, 'active': active_c, 'inactive': inactive_c},
        'buildings': {'total': total_b, 'verified': verified_b, 'pending': pending_b, 'rejected': rejected_b},
        'facilities': {'total': total_f, 'verified': verified_f, 'pending': pending_f, 'rejected': rejected_f},
        'navigation': {'total_events': total_events},
    }), 200


@analytics_bp.route('/admin/analytics/navigation', methods=['GET'])
@jwt_required()
def analytics_navigation():
    current_user = User.query.get(get_jwt_identity())
    if not current_user or current_user.role.name not in ('Super Admin', 'Admin'):
        return jsonify({"msg": "Forbidden"}), 403
    cf = _campus_filter(current_user)
    start_dt, end_dt = _parse_dates()

    nq = NavigationEvent.query
    if cf is not None:
        nq = nq.filter(NavigationEvent.campus_id.in_(cf))
    nq = _apply_date(nq, NavigationEvent.created_at, start_dt, end_dt)

    # Most searched destinations
    dest_rows = db.session.query(NavigationEvent.destination, func.count(NavigationEvent.id)) \
        .filter(NavigationEvent.id.in_([e.id for e in nq.all()])) \
        .group_by(NavigationEvent.destination).order_by(func.count(NavigationEvent.id).desc()).limit(10).all()
    top_destinations = [{'destination': r[0] or 'Unknown', 'count': r[1]} for r in dest_rows]

    # Event type counts
    type_rows = db.session.query(NavigationEvent.event_type, func.count(NavigationEvent.id)) \
        .filter(NavigationEvent.id.in_([e.id for e in nq.all()])) \
        .group_by(NavigationEvent.event_type).all()
    type_counts = [{'event_type': r[0], 'count': r[1]} for r in type_rows]

    return jsonify({
        'top_destinations': top_destinations,
        'event_type_counts': type_counts,
        'total_events': nq.count(),
    }), 200


@analytics_bp.route('/analytics/events', methods=['POST'])
def record_event():
    data = request.get_json() or {}
    event_type = data.get('event_type')
    if event_type not in ['Building Search', 'Destination Search', 'Navigation Started', 'Route Requested', 'Destination Selected']:
        return jsonify({'msg': 'Invalid event_type'}), 400
    ev = NavigationEvent(
        user_id=data.get('user_id'),
        campus_id=data.get('campus_id'),
        building_id=data.get('building_id'),
        event_type=event_type,
        source=data.get('source'),
        destination=data.get('destination'),
    )
    db.session.add(ev)
    db.session.commit()
    return jsonify({'msg': 'recorded', 'id': ev.id}), 201


@analytics_bp.route('/admin/analytics/export', methods=['GET'])
@jwt_required()
def export_report():
    current_user = User.query.get(get_jwt_identity())
    if not current_user or current_user.role.name not in ('Super Admin', 'Admin'):
        return jsonify({"msg": "Forbidden"}), 403
    fmt = request.args.get('format', 'csv').lower()
    report_type = request.args.get('report_type', 'overview')

    cf = _campus_filter(current_user)
    start_dt, end_dt = _parse_dates()

    # Build simple CSV
    if fmt == 'csv':
        lines = ['Metric,Value']
        # users
        lines.append(f'Total Users,{User.query.count()}')
        lines.append(f'Students,{User.query.join(Role).filter(Role.name=="Student").count()}')
        lines.append(f'Faculty,{User.query.join(Role).filter(Role.name=="Faculty").count()}')
        lines.append(f'Admins,{User.query.join(Role).filter(Role.name.in_(["Admin","Super Admin"])).count()}')
        lines.append(f'Active Users,{User.query.filter_by(is_active=True).count()}')
        # campuses
        cq = Campus.query
        if cf is not None:
            cq = cq.filter(Campus.id.in_(cf))
        lines.append(f'Total Campuses,{cq.count()}')
        # buildings
        bq = Building.query
        if cf is not None:
            bq = bq.filter(Building.campus_id.in_(cf))
        lines.append(f'Total Buildings,{bq.count()}')
        lines.append(f'Verified Buildings,{bq.filter_by(verification_status="Verified").count()}')
        lines.append(f'Pending Buildings,{bq.filter_by(verification_status="Pending").count()}')
        lines.append(f'Rejected Buildings,{bq.filter_by(verification_status="Rejected").count()}')
        # facilities
        fq = BuildingFacility.query
        if cf is not None:
            fq = fq.filter(BuildingFacility.campus_id.in_(cf))
        lines.append(f'Total Facilities,{fq.count()}')

        content = '\n'.join(lines)
        resp = make_response(content)
        resp.headers['Content-Type'] = 'text/csv'
        resp.headers['Content-Disposition'] = f'attachment; filename={report_type}_report.csv'
        return resp

    if fmt == 'xlsx':
        try:
            import openpyxl
        except ImportError:
            return jsonify({'msg': 'openpyxl not available'}), 500
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = 'Analytics'
        ws.append(['Metric', 'Value'])
        ws.append(['Total Users', User.query.count()])
        ws.append(['Students', User.query.join(Role).filter(Role.name == 'Student').count()])
        ws.append(['Faculty', User.query.join(Role).filter(Role.name == 'Faculty').count()])
        ws.append(['Admins', User.query.join(Role).filter(Role.name.in_(['Admin', 'Super Admin'])).count()])
        ws.append(['Active Users', User.query.filter_by(is_active=True).count()])
        cq = Campus.query
        if cf is not None:
            cq = cq.filter(Campus.id.in_(cf))
        ws.append(['Total Campuses', cq.count()])
        bq = Building.query
        if cf is not None:
            bq = bq.filter(Building.campus_id.in_(cf))
        ws.append(['Total Buildings', bq.count()])
        ws.append(['Verified Buildings', bq.filter_by(verification_status='Verified').count()])
        fq = BuildingFacility.query
        if cf is not None:
            fq = fq.filter(BuildingFacility.campus_id.in_(cf))
        ws.append(['Total Facilities', fq.count()])
        from io import BytesIO
        buf = BytesIO()
        wb.save(buf)
        buf.seek(0)
        resp = make_response(buf.read())
        resp.headers['Content-Type'] = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        resp.headers['Content-Disposition'] = f'attachment; filename={report_type}_report.xlsx'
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
        elements.append(Paragraph('Campus Navigator Analytics Report', styles['Title']))
        cq = Campus.query
        if cf is not None:
            cq = cq.filter(Campus.id.in_(cf))
        bq = Building.query
        if cf is not None:
            bq = bq.filter(Building.campus_id.in_(cf))
        fq = BuildingFacility.query
        if cf is not None:
            fq = fq.filter(BuildingFacility.campus_id.in_(cf))
        data = [
            ['Metric', 'Value'],
            ['Total Users', User.query.count()],
            ['Students', User.query.join(Role).filter(Role.name == 'Student').count()],
            ['Faculty', User.query.join(Role).filter(Role.name == 'Faculty').count()],
            ['Admins', User.query.join(Role).filter(Role.name.in_(['Admin', 'Super Admin'])).count()],
            ['Active Users', User.query.filter_by(is_active=True).count()],
            ['Total Campuses', cq.count()],
            ['Total Buildings', bq.count()],
            ['Verified Buildings', bq.filter_by(verification_status='Verified').count()],
            ['Total Facilities', fq.count()],
        ]
        t = Table(data)
        t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), colors.grey),
                              ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                              ('GRID', (0, 0), (-1, -1), 0.5, colors.black)]))
        elements.append(t)
        doc.build(elements)
        buf.seek(0)
        resp = make_response(buf.read())
        resp.headers['Content-Type'] = 'application/pdf'
        resp.headers['Content-Disposition'] = f'attachment; filename={report_type}_report.pdf'
        return resp

    return jsonify({'msg': 'Unsupported format'}), 400
