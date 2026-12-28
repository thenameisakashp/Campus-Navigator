from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from backend.app import db
from backend.app.models.user import User, Role
from backend.app.models.location import (
    Campus, Building, Floor, Room, Department, BuildingFacility
)
from backend.app.routes.auth import role_required

dashboard_bp = Blueprint('dashboard', __name__)


@dashboard_bp.route('/admin/dashboard/overview', methods=['GET'])
@jwt_required()
def dashboard_overview():
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)

    # Determine accessible campuses for Admin (campus-specific)
    if current_user.role.name == 'Super Admin':
        campus_filter = None
    elif current_user.role.name == 'Admin':
        campus_ids = [c.id for c in current_user.managed_campuses.all()]
        campus_filter = campus_ids
    else:
        return jsonify({"msg": "Forbidden"}), 403

    # Users
    user_q = User.query
    total_users = user_q.count()
    students = user_q.join(Role).filter(Role.name == 'Student').count()
    faculty = user_q.join(Role).filter(Role.name == 'Faculty').count()
    admins = user_q.join(Role).filter(Role.name.in_(['Admin', 'Super Admin'])).count()
    active_users = user_q.filter_by(is_active=True).count()
    inactive_users = user_q.filter_by(is_active=False).count()

    # Campuses
    campus_q = Campus.query
    if campus_filter is not None:
        campus_q = campus_q.filter(Campus.id.in_(campus_filter))
    total_campuses = campus_q.count()
    active_campuses = campus_q.filter_by(is_active=True).count()
    inactive_campuses = campus_q.filter_by(is_active=False).count()

    # Infrastructure
    building_q = Building.query
    if campus_filter is not None:
        building_q = building_q.filter(Building.campus_id.in_(campus_filter))
    total_buildings = building_q.count()
    pending_buildings = building_q.filter_by(verification_status='Pending').count()
    verified_buildings = building_q.filter_by(verification_status='Verified').count()
    rejected_buildings = building_q.filter_by(verification_status='Rejected').count()

    floor_q = Floor.query.join(Building).filter(Building.campus_id.in_(campus_filter)) if campus_filter is not None else Floor.query
    total_floors = floor_q.count()

    room_q = Room.query.join(Floor).join(Building)
    if campus_filter is not None:
        room_q = room_q.filter(Building.campus_id.in_(campus_filter))
    total_rooms = room_q.count()

    dept_q = Department.query
    if campus_filter is not None:
        dept_q = dept_q.filter(Department.campus_id.in_(campus_filter))
    total_departments = dept_q.count()

    fac_q = BuildingFacility.query
    if campus_filter is not None:
        fac_q = fac_q.filter(BuildingFacility.campus_id.in_(campus_filter))
    total_facilities = fac_q.count()
    pending_facilities = fac_q.filter_by(verification_status='Pending').count()
    verified_facilities = fac_q.filter_by(verification_status='Verified').count()
    rejected_facilities = fac_q.filter_by(verification_status='Rejected').count()

    # Campus distribution for charts
    campus_dist = []
    for c in (Campus.query.filter(Campus.id.in_(campus_filter)).all() if campus_filter is not None else Campus.query.all()):
        bcount = Building.query.filter_by(campus_id=c.id).count()
        fcount = BuildingFacility.query.filter_by(campus_id=c.id).count()
        campus_dist.append({
            'campus_id': c.id,
            'name': c.name,
            'short_name': c.short_name,
            'buildings': bcount,
            'facilities': fcount,
        })

    # Building category distribution
    from sqlalchemy import func
    cat_q = db.session.query(Building.building_category, func.count(Building.id))
    if campus_filter is not None:
        cat_q = cat_q.filter(Building.campus_id.in_(campus_filter))
    cat_rows = cat_q.group_by(Building.building_category).all()
    category_dist = [{'category': (r[0] or 'Uncategorized'), 'count': r[1]} for r in cat_rows]

    # Facility type distribution
    type_q = db.session.query(BuildingFacility.facility_type, func.count(BuildingFacility.id))
    if campus_filter is not None:
        type_q = type_q.filter(BuildingFacility.campus_id.in_(campus_filter))
    type_rows = type_q.group_by(BuildingFacility.facility_type).all()
    facility_type_dist = [{'type': (r[0] or 'Other'), 'count': r[1]} for r in type_rows]

    return jsonify({
        'users': {
            'total': total_users,
            'students': students,
            'faculty': faculty,
            'admins': admins,
            'active': active_users,
            'inactive': inactive_users,
        },
        'campuses': {
            'total': total_campuses,
            'active': active_campuses,
            'inactive': inactive_campuses,
        },
        'infrastructure': {
            'buildings': total_buildings,
            'floors': total_floors,
            'rooms': total_rooms,
            'departments': total_departments,
            'facilities': total_facilities,
        },
        'verification': {
            'pending_buildings': pending_buildings,
            'verified_buildings': verified_buildings,
            'rejected_buildings': rejected_buildings,
            'pending_facilities': pending_facilities,
            'verified_facilities': verified_facilities,
            'rejected_facilities': rejected_facilities,
        },
        'charts': {
            'campus_distribution': campus_dist,
            'building_category_distribution': category_dist,
            'facility_type_distribution': facility_type_dist,
        },
    }), 200