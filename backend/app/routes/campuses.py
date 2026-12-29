from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from backend.app import db
from backend.app.models.location import Campus, CampusAdmin
from backend.app.models.user import User, Role
from backend.app.services.audit_service import log_campus_activity
from backend.app.routes.auth import role_required
from sqlalchemy import or_

campuses_bp = Blueprint('campuses', __name__)

@campuses_bp.route('/', methods=['GET'])
def list_campuses():
    page = request.args.get('page', 1, type=int)
    per_page = min(request.args.get('per_page', 20, type=int), 100)
    search = request.args.get('search', '').strip()
    city_filter = request.args.get('city', '').strip()
    status_filter = request.args.get('status', '').strip()

    q = Campus.query
    if search:
        q = q.filter(or_(Campus.name.ilike(f'%{search}%'), Campus.short_name.ilike(f'%{search}%')))
    if city_filter:
        q = q.filter_by(city=city_filter)
    if status_filter:
        if status_filter.lower() == 'active':
            q = q.filter_by(is_active=True)
        elif status_filter.lower() == 'inactive':
            q = q.filter_by(is_active=False)

    pagination = q.order_by(Campus.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)

    campuses = []
    for c in pagination.items:
        campuses.append({
            'id': c.id,
            'name': c.name,
            'short_name': c.short_name,
            'description': c.description,
            'institution_name': c.institution_name,
            'address': c.address,
            'city': c.city,
            'state': c.state,
            'country': c.country,
            'postal_code': c.postal_code,
            'latitude': c.latitude,
            'longitude': c.longitude,
            'boundary_coordinates': c.boundary_coordinates,
            'contact_email': c.contact_email,
            'contact_phone': c.contact_phone,
            'website': c.website,
            'logo_url': c.logo_url,
            'default_zoom': c.default_zoom,
            'is_active': c.is_active,
            'created_at': c.created_at.isoformat() if c.created_at else None,
            'updated_at': c.updated_at.isoformat() if c.updated_at else None,
            'created_by': c.created_by,
        })

    return jsonify({
        'campuses': campuses,
        'page': page,
        'per_page': per_page,
        'total': pagination.total,
        'pages': pagination.pages,
    }), 200

@campuses_bp.route('/<int:campus_id>', methods=['GET'])
def get_campus(campus_id):
    campus = Campus.query.get_or_404(campus_id)
    return jsonify({
        'id': campus.id,
        'name': campus.name,
        'short_name': campus.short_name,
        'description': campus.description,
        'institution_name': campus.institution_name,
        'address': campus.address,
        'city': campus.city,
        'state': campus.state,
        'country': campus.country,
        'postal_code': campus.postal_code,
        'latitude': campus.latitude,
        'longitude': campus.longitude,
        'boundary_coordinates': campus.boundary_coordinates,
        'contact_email': campus.contact_email,
        'contact_phone': campus.contact_phone,
        'website': campus.website,
        'logo_url': campus.logo_url,
        'default_zoom': campus.default_zoom,
        'is_active': campus.is_active,
        'created_at': campus.created_at.isoformat() if campus.created_at else None,
        'updated_at': campus.updated_at.isoformat() if campus.updated_at else None,
        'created_by': campus.created_by,
        'administrators': [{'id': a.id, 'name': a.full_name or a.username, 'email': a.email} for a in campus.administrators],
    }), 200

@campuses_bp.route('/', methods=['POST'])
@role_required(['Super Admin'])
def create_campus():
    data = request.get_json() or {}

    required = ['name', 'short_name', 'latitude', 'longitude']
    for field in required:
        if not data.get(field):
            return jsonify({"msg": f"{field} is required"}), 400

    if Campus.query.filter_by(short_name=data['short_name']).first():
        return jsonify({"msg": "Campus code already exists"}), 400

    try:
        lat = float(data['latitude'])
        lon = float(data['longitude'])
    except (ValueError, TypeError):
        return jsonify({"msg": "Invalid coordinates"}), 400

    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return jsonify({"msg": "Coordinates out of range"}), 400

    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    campus = Campus(
        name=data['name'],
        short_name=data['short_name'],
        description=data.get('description'),
        institution_name=data.get('institution_name'),
        address=data.get('address'),
        city=data.get('city'),
        state=data.get('state'),
        country=data.get('country', 'India'),
        postal_code=data.get('postal_code'),
        latitude=lat,
        longitude=lon,
        boundary_coordinates=data.get('boundary_coordinates'),
        contact_email=data.get('contact_email'),
        contact_phone=data.get('contact_phone'),
        website=data.get('website'),
        logo_url=data.get('logo_url'),
        default_zoom=data.get('default_zoom', 17),
        is_active=data.get('is_active', True),
        created_by=current_user_id,
    )
    db.session.add(campus)
    db.session.commit()
    log_campus_activity(
        action='CAMPUS_CREATE',
        campus=campus,
        user=current_user,
        status='SUCCESS',
        description=f'Campus created: {campus.name}',
    )
    db.session.commit()

    return jsonify({
        'id': campus.id,
        'name': campus.name,
        'short_name': campus.short_name,
        'latitude': campus.latitude,
        'longitude': campus.longitude,
    }), 201

@campuses_bp.route('/<int:campus_id>', methods=['PUT', 'PATCH'])
@role_required(['Super Admin', 'Admin'])
def update_campus(campus_id):
    campus = Campus.query.get_or_404(campus_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)

    # Admin can only update assigned campuses
    if current_user.role.name == 'Admin':
        if campus not in current_user.managed_campuses.all():
            return jsonify({"msg": "Forbidden"}), 403

    data = request.get_json() or {}

    # Capture old values before modification
    old_values = {
        'name': campus.name,
        'short_name': campus.short_name,
        'description': campus.description,
        'is_active': campus.is_active,
    }

    if 'name' in data: campus.name = data['name']
    if 'short_name' in data:
        if Campus.query.filter(Campus.id != campus_id, Campus.short_name == data['short_name']).first():
            return jsonify({"msg": "Campus code already exists"}), 400
        campus.short_name = data['short_name']
    if 'description' in data: campus.description = data['description']
    if 'institution_name' in data: campus.institution_name = data['institution_name']
    if 'address' in data: campus.address = data['address']
    if 'city' in data: campus.city = data['city']
    if 'state' in data: campus.state = data['state']
    if 'country' in data: campus.country = data['country']
    if 'postal_code' in data: campus.postal_code = data['postal_code']
    if 'latitude' in data:
        try:
            campus.latitude = float(data['latitude'])
        except (ValueError, TypeError):
            return jsonify({"msg": "Invalid latitude"}), 400
    if 'longitude' in data:
        try:
            campus.longitude = float(data['longitude'])
        except (ValueError, TypeError):
            return jsonify({"msg": "Invalid longitude"}), 400
    if 'boundary_coordinates' in data: campus.boundary_coordinates = data['boundary_coordinates']
    if 'contact_email' in data: campus.contact_email = data['contact_email']
    if 'contact_phone' in data: campus.contact_phone = data['contact_phone']
    if 'website' in data: campus.website = data['website']
    if 'logo_url' in data: campus.logo_url = data['logo_url']
    if 'default_zoom' in data: campus.default_zoom = data['default_zoom']
    if 'is_active' in data: campus.is_active = bool(data['is_active'])

    db.session.commit()
    new_values = {
        'name': campus.name,
        'short_name': campus.short_name,
        'description': campus.description,
        'is_active': campus.is_active,
    }
    log_campus_activity(
        action='CAMPUS_UPDATE',
        campus=campus,
        user=current_user,
        status='SUCCESS',
        description=f'Campus updated: {campus.name}',
        old_values=old_values,
        new_values=new_values,
    )
    db.session.commit()
    return jsonify({"msg": "Campus updated successfully"}), 200

@campuses_bp.route('/<int:campus_id>/status', methods=['PATCH'])
@role_required(['Super Admin', 'Admin'])
def toggle_campus_status(campus_id):
    campus = Campus.query.get_or_404(campus_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)

    if current_user.role.name == 'Admin':
        if campus not in current_user.managed_campuses.all():
            return jsonify({"msg": "Forbidden"}), 403

    data = request.get_json() or {}
    if 'is_active' in data:
        campus.is_active = bool(data['is_active'])
    else:
        campus.is_active = not campus.is_active

    db.session.commit()
    log_campus_activity(
        action='CAMPUS_TOGGLE_STATUS',
        campus=campus,
        user=current_user,
        status='SUCCESS',
        description=f'Campus status toggled: {campus.name}',
        old_values={'is_active': not campus.is_active},
        new_values={'is_active': campus.is_active},
    )
    db.session.commit()
    return jsonify({'id': campus.id, 'is_active': campus.is_active}), 200

@campuses_bp.route('/<int:campus_id>', methods=['DELETE'])
@role_required(['Super Admin'])
def delete_campus(campus_id):
    campus = Campus.query.get_or_404(campus_id)

    # Prevent deletion if locations exist
    if campus.locations:
        return jsonify({"msg": "Cannot delete campus with existing locations. Deactivate instead."}), 400

    db.session.delete(campus)
    db.session.commit()
    log_campus_activity(
        action='CAMPUS_DELETE',
        campus=campus,
        user=current_user,
        status='SUCCESS',
        description=f'Campus deleted: {campus.name}',
        old_values={'id': campus.id, 'name': campus.name, 'short_name': campus.short_name},
        new_values=None,
    )
    db.session.commit()
    return jsonify({"msg": "Campus deleted successfully"}), 200

@campuses_bp.route('/<int:campus_id>/stats', methods=['GET'])
@jwt_required()
def campus_stats(campus_id):
    campus = Campus.query.get_or_404(campus_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)

    if current_user.role.name not in ['Admin', 'Super Admin']:
        return jsonify({"msg": "Forbidden"}), 403

    if current_user.role.name == 'Admin' and campus not in current_user.managed_campuses.all():
        return jsonify({"msg": "Forbidden"}), 403

    total_locations = Location.query.filter_by(campus_id=campus_id).count()
    total_events = Event.query.join(Location).filter(Location.campus_id == campus_id).count() if False else 0
    # Events don't have campus_id directly, count via location
    from backend.app.models.event import Event
    total_events = Event.query.filter(Event.location_id.in_(
        db.session.query(Location.id).filter_by(campus_id=campus_id)
    )).count()

    return jsonify({
        'campus_id': campus_id,
        'campus_name': campus.name,
        'total_locations': total_locations,
        'total_events': total_events,
        'total_administrators': campus.administrators.count() if hasattr(campus.administrators, 'count') else len(campus.administrators),
        'is_active': campus.is_active,
    }), 200

# Campus Administrator Management

@campuses_bp.route('/<int:campus_id>/administrators', methods=['GET'])
@role_required(['Super Admin', 'Admin'])
def list_campus_administrators(campus_id):
    campus = Campus.query.get_or_404(campus_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)

    if current_user.role.name == 'Admin' and campus not in current_user.managed_campuses.all():
        return jsonify({"msg": "Forbidden"}), 403

    admins = [{'id': a.id, 'name': a.full_name or a.username, 'email': a.email, 'role': a.role.name} for a in campus.administrators]
    return jsonify({'administrators': admins}), 200

@campuses_bp.route('/<int:campus_id>/administrators', methods=['POST'])
@role_required(['Super Admin'])
def assign_administrator(campus_id):
    campus = Campus.query.get_or_404(campus_id)
    data = request.get_json() or {}
    user_id = data.get('user_id')

    if not user_id:
        return jsonify({"msg": "user_id is required"}), 400

    user = User.query.get(user_id)
    if not user:
        return jsonify({"msg": "User not found"}), 404

    if user.role.name not in ['Admin', 'Super Admin']:
        return jsonify({"msg": "User must be an Admin or Super Admin"}), 400

    if user not in campus.administrators:
        campus.administrators.append(user)
        db.session.commit()
        log_campus_activity(
            action='CAMPUS_ADMIN_ASSIGN',
            campus=campus,
            user=current_user,
            status='SUCCESS',
            description=f'Administrator assigned: {user.email} to {campus.name}',
            old_values=None,
            new_values={'user_id': user.id, 'user_email': user.email},
        )
        db.session.commit()

    return jsonify({"msg": "Administrator assigned successfully"}), 200

@campuses_bp.route('/<int:campus_id>/administrators/<int:user_id>', methods=['DELETE'])
@role_required(['Super Admin'])
def remove_administrator(campus_id, user_id):
    campus = Campus.query.get_or_404(campus_id)
    user = User.query.get_or_404(user_id)

    if user in campus.administrators:
        campus.administrators.remove(user)
        db.session.commit()
        log_campus_activity(
            action='CAMPUS_ADMIN_REMOVE',
            campus=campus,
            user=current_user,
            status='SUCCESS',
            description=f'Administrator removed: {user.email} from {campus.name}',
            old_values={'user_id': user.id, 'user_email': user.email},
            new_values=None,
        )
        db.session.commit()

    return jsonify({"msg": "Administrator removed successfully"}), 200