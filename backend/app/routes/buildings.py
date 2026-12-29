from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from backend.app import db
from backend.app.models.location import (
    Campus, Building, Floor, Room, Department, BuildingFacility
)
from backend.app.models.user import User
from backend.app.routes.auth import role_required
from backend.app.services.audit_service import (
    log_building_activity,
    log_campus_activity,
    log_verification_activity,
)
from sqlalchemy import or_

buildings_bp = Blueprint('buildings', __name__)

VERIFICATION_STATUSES = ['Pending', 'Verified', 'Rejected']


def _building_payload(b):
    return {
        'id': b.id,
        'campus_id': b.campus_id,
        'building_name': b.building_name,
        'building_code': b.building_code,
        'description': b.description,
        'building_category': b.building_category,
        'latitude': b.latitude,
        'longitude': b.longitude,
        'rooftop_latitude': b.rooftop_latitude,
        'rooftop_longitude': b.rooftop_longitude,
        'address': b.address,
        'number_of_floors': b.number_of_floors,
        'image_url': b.image_url,
        'accessibility_information': b.accessibility_information,
        'opening_hours': b.opening_hours,
        'verification_status': b.verification_status,
        'verified_by': b.verified_by,
        'verified_at': b.verified_at.isoformat() if b.verified_at else None,
        'rejection_reason': b.rejection_reason,
        'is_active': b.is_active,
        'created_at': b.created_at.isoformat() if b.created_at else None,
        'updated_at': b.updated_at.isoformat() if b.updated_at else None,
        'created_by': b.created_by,
        'floors_count': len(b.floors) if b.floors else 0,
        'facilities_count': len(b.facilities) if b.facilities else 0,
    }


def _can_manage_campus(user, campus_id):
    if user.role.name == 'Super Admin':
        return True
    if user.role.name == 'Admin':
        campus = Campus.query.get(campus_id)
        if campus and campus in user.managed_campuses.all():
            return True
    return False


# ---------- Buildings CRUD ----------

@buildings_bp.route('/campuses/<int:campus_id>/buildings', methods=['GET'])
def list_buildings(campus_id):
    Campus.query.get_or_404(campus_id)
    page = request.args.get('page', 1, type=int)
    per_page = min(request.args.get('per_page', 20, type=int), 100)
    search = request.args.get('search', '').strip()
    category = request.args.get('category', '').strip()
    status = request.args.get('status', '').strip()
    verification = request.args.get('verification_status', '').strip()

    q = Building.query.filter_by(campus_id=campus_id)
    if search:
        q = q.filter(or_(Building.building_name.ilike(f'%{search}%'),
                         Building.building_code.ilike(f'%{search}%')))
    if category:
        q = q.filter_by(building_category=category)
    if status:
        if status.lower() == 'active':
            q = q.filter_by(is_active=True)
        elif status.lower() == 'inactive':
            q = q.filter_by(is_active=False)
    if verification:
        q = q.filter_by(verification_status=verification)

    pagination = q.order_by(Building.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        'buildings': [_building_payload(b) for b in pagination.items],
        'page': page,
        'per_page': per_page,
        'total': pagination.total,
        'pages': pagination.pages,
    }), 200


@buildings_bp.route('/buildings/<int:building_id>', methods=['GET'])
def get_building(building_id):
    b = Building.query.get_or_404(building_id)
    payload = _building_payload(b)
    payload['floors'] = [f.to_dict() for f in b.floors]
    payload['facilities'] = [f.to_dict() for f in b.facilities]
    return jsonify(payload), 200


@buildings_bp.route('/campuses/<int:campus_id>/buildings', methods=['POST'])
@role_required(['Super Admin', 'Admin'])
def create_building(campus_id):
    campus = Campus.query.get_or_404(campus_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)

    if not _can_manage_campus(current_user, campus_id):
        return jsonify({"msg": "Forbidden"}), 403

    data = request.get_json() or {}
    required = ['building_name', 'latitude', 'longitude']
    for field in required:
        if data.get(field) is None or data.get(field) == '':
            return jsonify({"msg": f"{field} is required"}), 400

    # Duplicate prevention by name within campus
    if Building.query.filter_by(campus_id=campus_id, building_name=data['building_name']).first():
        return jsonify({"msg": "Building name already exists in this campus"}), 400
    if data.get('building_code') and Building.query.filter_by(campus_id=campus_id, building_code=data['building_code']).first():
        return jsonify({"msg": "Building code already exists in this campus"}), 400

    try:
        lat = float(data['latitude'])
        lon = float(data['longitude'])
    except (ValueError, TypeError):
        return jsonify({"msg": "Invalid coordinates"}), 400
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return jsonify({"msg": "Coordinates out of range"}), 400

    rooftop_lat = data.get('rooftop_latitude')
    rooftop_lon = data.get('rooftop_longitude')
    if rooftop_lat is not None:
        try:
            rooftop_lat = float(rooftop_lat)
            if not (-90 <= rooftop_lat <= 90):
                return jsonify({"msg": "Invalid rooftop latitude"}), 400
        except (ValueError, TypeError):
            return jsonify({"msg": "Invalid rooftop latitude"}), 400
    if rooftop_lon is not None:
        try:
            rooftop_lon = float(rooftop_lon)
            if not (-180 <= rooftop_lon <= 180):
                return jsonify({"msg": "Invalid rooftop longitude"}), 400
        except (ValueError, TypeError):
            return jsonify({"msg": "Invalid rooftop longitude"}), 400

    building = Building(
        campus_id=campus_id,
        building_name=data['building_name'],
        building_code=data.get('building_code'),
        description=data.get('description'),
        building_category=data.get('building_category'),
        latitude=lat,
        longitude=lon,
        rooftop_latitude=rooftop_lat,
        rooftop_longitude=rooftop_lon,
        address=data.get('address'),
        number_of_floors=data.get('number_of_floors', 1),
        image_url=data.get('image_url'),
        accessibility_information=data.get('accessibility_information'),
        opening_hours=data.get('opening_hours'),
        verification_status='Pending',
        is_active=data.get('is_active', True),
        created_by=current_user_id,
    )
    db.session.add(building)
    db.session.commit()
    log_building_activity(
        action='BUILDING_CREATE',
        campus_id=campus_id,
        building=building,
        user=current_user,
        status='SUCCESS',
        description=f'Building created: {building.building_name} ({campus_id})',
        old_values=None,
        new_values={'building_id': building.id, 'building_name': building.building_name},
    )
    return jsonify(_building_payload(building)), 201


@buildings_bp.route('/buildings/<int:building_id>', methods=['PUT', 'PATCH'])
@role_required(['Super Admin', 'Admin'])
def update_building(building_id):
    building = Building.query.get_or_404(building_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not _can_manage_campus(current_user, building.campus_id):
        return jsonify({"msg": "Forbidden"}), 403

    data = request.get_json() or {}
    if 'building_name' in data:
        if Building.query.filter(Building.id != building_id, Building.campus_id == building.campus_id,
                                Building.building_name == data['building_name']).first():
            return jsonify({"msg": "Building name already exists in this campus"}), 400
        building.building_name = data['building_name']
    if 'building_code' in data:
        if data['building_code'] and Building.query.filter(Building.id != building_id, Building.campus_id == building.campus_id,
                                                          Building.building_code == data['building_code']).first():
            return jsonify({"msg": "Building code already exists in this campus"}), 400
        building.building_code = data['building_code']
    if 'description' in data: building.description = data['description']
    if 'building_category' in data: building.building_category = data['building_category']
    if 'address' in data: building.address = data['address']
    if 'number_of_floors' in data: building.number_of_floors = data['number_of_floors']
    if 'image_url' in data: building.image_url = data['image_url']
    if 'accessibility_information' in data: building.accessibility_information = data['accessibility_information']
    if 'opening_hours' in data: building.opening_hours = data['opening_hours']
    if 'is_active' in data: building.is_active = bool(data['is_active'])

    if 'latitude' in data:
        try:
            lat = float(data['latitude'])
            if not (-90 <= lat <= 90): raise ValueError
            building.latitude = lat
        except (ValueError, TypeError):
            return jsonify({"msg": "Invalid latitude"}), 400
    if 'longitude' in data:
        try:
            lon = float(data['longitude'])
            if not (-180 <= lon <= 180): raise ValueError
            building.longitude = lon
        except (ValueError, TypeError):
            return jsonify({"msg": "Invalid longitude"}), 400
    if 'rooftop_latitude' in data:
        val = data['rooftop_latitude']
        if val is None or val == '':
            building.rooftop_latitude = None
        else:
            try:
                rl = float(val)
                if not (-90 <= rl <= 90): raise ValueError
                building.rooftop_latitude = rl
            except (ValueError, TypeError):
                return jsonify({"msg": "Invalid rooftop latitude"}), 400
    if 'rooftop_longitude' in data:
        val = data['rooftop_longitude']
        if val is None or val == '':
            building.rooftop_longitude = None
        else:
            try:
                rl = float(val)
                if not (-180 <= rl <= 180): raise ValueError
                building.rooftop_longitude = rl
            except (ValueError, TypeError):
                return jsonify({"msg": "Invalid rooftop longitude"}), 400

    db.session.commit()
    log_building_activity(
        action='BUILDING_UPDATE',
        campus_id=building.campus_id,
        building=building,
        user=current_user,
        status='SUCCESS',
        description=f'Building updated: {building.building_name} (id={building.id})',
        old_values=None,  # Would need snapshot of previous values
        new_values={'building_id': building.id, 'building_name': building.building_name},
    )
    return jsonify({"msg": "Building updated successfully"}), 200


@buildings_bp.route('/buildings/<int:building_id>', methods=['DELETE'])
@role_required(['Super Admin'])
def delete_building(building_id):
    building = Building.query.get_or_404(building_id)
    current_user = User.query.get(get_jwt_identity())
    if building.floors:
        return jsonify({"msg": "Cannot delete building with existing floors. Remove floors first."}), 400
    db.session.delete(building)
    db.session.commit()
    log_building_activity(
        action='BUILDING_DELETE',
        campus_id=building.campus_id,
        building=building,
        user=current_user,
        status='SUCCESS',
        description=f'Building deleted: {building.building_name} (id={building.id})',
        old_values={'building_id': building.id, 'building_name': building.building_name},
        new_values=None,
    )
    return jsonify({"msg": "Building deleted successfully"}), 200


# ---------- Verification workflow ----------

@buildings_bp.route('/buildings/<int:building_id>/verify', methods=['PATCH'])
@role_required(['Super Admin', 'Admin'])
def verify_building(building_id):
    building = Building.query.get_or_404(building_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not _can_manage_campus(current_user, building.campus_id):
        return jsonify({"msg": "Forbidden"}), 403

    data = request.get_json() or {}
    status = data.get('status', 'Verified')
    if status not in VERIFICATION_STATUSES:
        return jsonify({"msg": f"Invalid status. Must be one of {VERIFICATION_STATUSES}"}), 400

    from datetime import datetime
    building.verification_status = status
    building.verified_by = current_user_id
    building.verified_at = datetime.utcnow() if status == 'Verified' else None
    building.rejection_reason = data.get('rejection_reason') if status == 'Rejected' else None
    building.last_verification_update = datetime.utcnow()
    db.session.commit()
    log_verification_activity(
        action='BUILDING_VERIFY',
        campus_id=building.campus_id,
        entity_type='Building',
        entity_id=building.id,
        user=current_user,
        status='SUCCESS',
        description=f'Building verification: {building.building_name} -> {status}',
    )
    return jsonify({"msg": f"Building {status.lower()}", "verification_status": building.verification_status}), 200


# ---------- Floors ----------

@buildings_bp.route('/buildings/<int:building_id>/floors', methods=['GET'])
def list_floors(building_id):
    Building.query.get_or_404(building_id)
    floors = Floor.query.filter_by(building_id=building_id).order_by(Floor.floor_number).all()
    return jsonify([f.to_dict() for f in floors]), 200


@buildings_bp.route('/buildings/<int:building_id>/floors', methods=['POST'])
@role_required(['Super Admin', 'Admin'])
def create_floor(building_id):
    building = Building.query.get_or_404(building_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not _can_manage_campus(current_user, building.campus_id):
        return jsonify({"msg": "Forbidden"}), 403

    data = request.get_json() or {}
    if data.get('floor_number') is None:
        return jsonify({"msg": "floor_number is required"}), 400

    try:
        fn = int(data['floor_number'])
    except (ValueError, TypeError):
        return jsonify({"msg": "Invalid floor_number"}), 400

    if Floor.query.filter_by(building_id=building_id, floor_number=fn).first():
        return jsonify({"msg": "Floor number already exists in this building"}), 400

    floor = Floor(
        building_id=building_id,
        floor_number=fn,
        floor_name=data.get('floor_name'),
        floor_description=data.get('floor_description'),
    )
    db.session.add(floor)
    db.session.commit()
    log_campus_activity(
        action='FLOOR_CREATE',
        campus_id=building.campus_id,
        user=current_user,
        status='SUCCESS',
        description=f'Floor created: floor {floor.floor_number} in building {building_id}',
        old_values=None,
        new_values={'floor_id': floor.id, 'floor_number': floor.floor_number, 'building_id': building_id},
    )
    return jsonify(floor.to_dict()), 201


@buildings_bp.route('/floors/<int:floor_id>', methods=['PUT', 'PATCH'])
@role_required(['Super Admin', 'Admin'])
def update_floor(floor_id):
    floor = Floor.query.get_or_404(floor_id)
    building = Building.query.get(floor.building_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not _can_manage_campus(current_user, building.campus_id):
        return jsonify({"msg": "Forbidden"}), 403

    data = request.get_json() or {}
    if 'floor_number' in data:
        try:
            fn = int(data['floor_number'])
        except (ValueError, TypeError):
            return jsonify({"msg": "Invalid floor_number"}), 400
        if Floor.query.filter(Floor.id != floor_id, Floor.building_id == floor.building_id, Floor.floor_number == fn).first():
            return jsonify({"msg": "Floor number already exists in this building"}), 400
        floor.floor_number = fn
    if 'floor_name' in data: floor.floor_name = data['floor_name']
    if 'floor_description' in data: floor.floor_description = data['floor_description']
    db.session.commit()
    log_campus_activity(
        action='FLOOR_UPDATE',
        campus_id=building.campus_id,
        user=current_user,
        status='SUCCESS',
        description=f'Floor updated: floor {floor.floor_number} in building {building_id}',
        old_values=None,
        new_values={'floor_id': floor.id, 'floor_number': floor.floor_number},
    )
    return jsonify({"msg": "Floor updated successfully"}), 200


@buildings_bp.route('/floors/<int:floor_id>', methods=['DELETE'])
@role_required(['Super Admin'])
def delete_floor(floor_id):
    floor = Floor.query.get_or_404(floor_id)
    building = Building.query.get(floor.building_id)
    current_user = User.query.get(get_jwt_identity())
    if floor.rooms:
        return jsonify({"msg": "Cannot delete floor with existing rooms. Remove rooms first."}), 400
    db.session.delete(floor)
    db.session.commit()
    log_campus_activity(
        action='FLOOR_DELETE',
        campus_id=building.campus_id if building else None,
        user=current_user,
        status='SUCCESS',
        description=f'Floor deleted: floor {floor.floor_number} in building {floor.building_id}',
        old_values={'floor_id': floor.id, 'floor_number': floor.floor_number},
        new_values=None,
    )
    return jsonify({"msg": "Floor deleted successfully"}), 200


# ---------- Rooms ----------

@buildings_bp.route('/floors/<int:floor_id>/rooms', methods=['GET'])
def list_rooms(floor_id):
    Floor.query.get_or_404(floor_id)
    rooms = Room.query.filter_by(floor_id=floor_id).order_by(Room.room_number).all()
    return jsonify([r.to_dict() for r in rooms]), 200


@buildings_bp.route('/floors/<int:floor_id>/rooms', methods=['POST'])
@role_required(['Super Admin', 'Admin'])
def create_room(floor_id):
    floor = Floor.query.get_or_404(floor_id)
    building = Building.query.get(floor.building_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not _can_manage_campus(current_user, building.campus_id):
        return jsonify({"msg": "Forbidden"}), 403

    data = request.get_json() or {}
    if not data.get('room_number'):
        return jsonify({"msg": "room_number is required"}), 400

    if Room.query.filter_by(floor_id=floor_id, room_number=data['room_number']).first():
        return jsonify({"msg": "Room number already exists on this floor"}), 400

    if data.get('department_id'):
        dept = Department.query.get(data['department_id'])
        if not dept or dept.campus_id != building.campus_id:
            return jsonify({"msg": "Invalid department for this campus"}), 400

    room = Room(
        floor_id=floor_id,
        room_number=data['room_number'],
        room_name=data.get('room_name'),
        room_type=data.get('room_type'),
        department_id=data.get('department_id'),
        description=data.get('description'),
        accessibility_information=data.get('accessibility_information'),
        is_active=data.get('is_active', True),
    )
    db.session.add(room)
    db.session.commit()
    log_campus_activity(
        action='ROOM_CREATE',
        campus_id=building.campus_id,
        user=current_user,
        status='SUCCESS',
        description=f'Room created: room {room.room_number} on floor {floor_id}',
        old_values=None,
        new_values={'room_id': room.id, 'room_number': room.room_number, 'floor_id': floor_id},
    )
    return jsonify(room.to_dict()), 201


@buildings_bp.route('/rooms/<int:room_id>', methods=['PUT', 'PATCH'])
@role_required(['Super Admin', 'Admin'])
def update_room(room_id):
    room = Room.query.get_or_404(room_id)
    floor = Floor.query.get(room.floor_id)
    building = Building.query.get(floor.building_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not _can_manage_campus(current_user, building.campus_id):
        return jsonify({"msg": "Forbidden"}), 403

    data = request.get_json() or {}
    if 'room_number' in data:
        if Room.query.filter(Room.id != room_id, Room.floor_id == room.floor_id, Room.room_number == data['room_number']).first():
            return jsonify({"msg": "Room number already exists on this floor"}), 400
        room.room_number = data['room_number']
    if 'room_name' in data: room.room_name = data['room_name']
    if 'room_type' in data: room.room_type = data['room_type']
    if 'department_id' in data:
        if data['department_id']:
            dept = Department.query.get(data['department_id'])
            if not dept or dept.campus_id != building.campus_id:
                return jsonify({"msg": "Invalid department for this campus"}), 400
        room.department_id = data['department_id']
    if 'description' in data: room.description = data['description']
    if 'accessibility_information' in data: room.accessibility_information = data['accessibility_information']
    if 'is_active' in data: room.is_active = bool(data['is_active'])
    db.session.commit()
    log_campus_activity(
        action='ROOM_UPDATE',
        campus_id=building.campus_id,
        user=current_user,
        status='SUCCESS',
        description=f'Room updated: room {room.room_number} on floor {floor_id}',
        old_values=None,
        new_values={'room_id': room.id, 'room_number': room.room_number},
    )
    return jsonify({"msg": "Room updated successfully"}), 200


@buildings_bp.route('/rooms/<int:room_id>', methods=['DELETE'])
@role_required(['Super Admin'])
def delete_room(room_id):
    room = Room.query.get_or_404(room_id)
    floor = Floor.query.get(room.floor_id)
    building = Building.query.get(floor.building_id) if floor else None
    current_user = User.query.get(get_jwt_identity())
    db.session.delete(room)
    db.session.commit()
    log_campus_activity(
        action='ROOM_DELETE',
        campus_id=building.campus_id if building else None,
        user=current_user,
        status='SUCCESS',
        description=f'Room deleted: room {room.room_number} (id={room.id})',
        old_values={'room_id': room.id, 'room_number': room.room_number},
        new_values=None,
    )
    return jsonify({"msg": "Room deleted successfully"}), 200


# ---------- Departments ----------

@buildings_bp.route('/campuses/<int:campus_id>/departments', methods=['GET'])
def list_departments(campus_id):
    Campus.query.get_or_404(campus_id)
    depts = Department.query.filter_by(campus_id=campus_id).order_by(Department.department_name).all()
    return jsonify([d.to_dict() for d in depts]), 200


@buildings_bp.route('/campuses/<int:campus_id>/departments', methods=['POST'])
@role_required(['Super Admin', 'Admin'])
def create_department(campus_id):
    Campus.query.get_or_404(campus_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not _can_manage_campus(current_user, campus_id):
        return jsonify({"msg": "Forbidden"}), 403

    data = request.get_json() or {}
    if not data.get('department_name'):
        return jsonify({"msg": "department_name is required"}), 400

    if Department.query.filter_by(campus_id=campus_id, department_name=data['department_name']).first():
        return jsonify({"msg": "Department already exists in this campus"}), 400

    building_id = data.get('building_id')
    if building_id:
        b = Building.query.get(building_id)
        if not b or b.campus_id != campus_id:
            return jsonify({"msg": "Invalid building for this campus"}), 400

    dept = Department(
        campus_id=campus_id,
        department_name=data['department_name'],
        department_code=data.get('department_code'),
        description=data.get('description'),
        building_id=building_id,
    )
    db.session.add(dept)
    db.session.commit()
    log_campus_activity(
        action='DEPARTMENT_CREATE',
        campus_id=campus_id,
        user=current_user,
        status='SUCCESS',
        description=f'Department created: {dept.department_name}',
        old_values=None,
        new_values={'department_id': dept.id, 'department_name': dept.department_name},
    )
    return jsonify(dept.to_dict()), 201


@buildings_bp.route('/departments/<int:dept_id>', methods=['PUT', 'PATCH'])
@role_required(['Super Admin', 'Admin'])
def update_department(dept_id):
    dept = Department.query.get_or_404(dept_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not _can_manage_campus(current_user, dept.campus_id):
        return jsonify({"msg": "Forbidden"}), 403

    data = request.get_json() or {}
    if 'department_name' in data:
        if Department.query.filter(Department.id != dept_id, Department.campus_id == dept.campus_id,
                                   Department.department_name == data['department_name']).first():
            return jsonify({"msg": "Department already exists in this campus"}), 400
        dept.department_name = data['department_name']
    if 'department_code' in data: dept.department_code = data['department_code']
    if 'description' in data: dept.description = data['description']
    if 'building_id' in data:
        bid = data['building_id']
        if bid:
            b = Building.query.get(bid)
            if not b or b.campus_id != dept.campus_id:
                return jsonify({"msg": "Invalid building for this campus"}), 400
        dept.building_id = bid
    if 'is_active' in data: dept.is_active = bool(data['is_active'])
    db.session.commit()
    log_campus_activity(
        action='DEPARTMENT_UPDATE',
        campus_id=dept.campus_id,
        user=current_user,
        status='SUCCESS',
        description=f'Department updated: {dept.department_name} (id={dept.id})',
        old_values=None,
        new_values={'department_id': dept.id, 'department_name': dept.department_name},
    )
    return jsonify({"msg": "Department updated successfully"}), 200


@buildings_bp.route('/departments/<int:dept_id>', methods=['DELETE'])
@role_required(['Super Admin'])
def delete_department(dept_id):
    dept = Department.query.get_or_404(dept_id)
    current_user = User.query.get(get_jwt_identity())
    db.session.delete(dept)
    db.session.commit()
    log_campus_activity(
        action='DEPARTMENT_DELETE',
        campus_id=dept.campus_id,
        user=current_user,
        status='SUCCESS',
        description=f'Department deleted: {dept.department_name} (id={dept.id})',
        old_values={'department_id': dept.id, 'department_name': dept.department_name},
        new_values=None,
    )
    return jsonify({"msg": "Department deleted successfully"}), 200


# ---------- Building Facilities ----------

@buildings_bp.route('/campuses/<int:campus_id>/facilities', methods=['GET'])
def list_campus_facilities(campus_id):
    Campus.query.get_or_404(campus_id)
    facilities = BuildingFacility.query.filter_by(campus_id=campus_id).order_by(BuildingFacility.facility_name).all()
    return jsonify([f.to_dict() for f in facilities]), 200


@buildings_bp.route('/buildings/<int:building_id>/facilities', methods=['GET'])
def list_building_facilities(building_id):
    Building.query.get_or_404(building_id)
    facilities = BuildingFacility.query.filter_by(building_id=building_id).order_by(BuildingFacility.facility_name).all()
    return jsonify([f.to_dict() for f in facilities]), 200


@buildings_bp.route('/facilities', methods=['POST'])
@role_required(['Super Admin', 'Admin'])
def create_facility():
    data = request.get_json() or {}
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)

    campus_id = data.get('campus_id')
    if not campus_id:
        return jsonify({"msg": "campus_id is required"}), 400
    campus = Campus.query.get(campus_id)
    if not campus:
        return jsonify({"msg": "Campus not found"}), 404
    if not _can_manage_campus(current_user, campus_id):
        return jsonify({"msg": "Forbidden"}), 403
    if not data.get('facility_name'):
        return jsonify({"msg": "facility_name is required"}), 400

    building_id = data.get('building_id')
    if building_id:
        b = Building.query.get(building_id)
        if not b or b.campus_id != campus_id:
            return jsonify({"msg": "Invalid building for this campus"}), 400

    floor_id = data.get('floor_id')
    if floor_id:
        fl = Floor.query.get(floor_id)
        if not fl:
            return jsonify({"msg": "Floor not found"}), 404
        bld = Building.query.get(fl.building_id)
        if not bld or bld.campus_id != campus_id:
            return jsonify({"msg": "Invalid floor for this campus"}), 400

    lat = data.get('latitude')
    lon = data.get('longitude')
    if lat is not None:
        try:
            lat = float(lat)
            if not (-90 <= lat <= 90): raise ValueError
        except (ValueError, TypeError):
            return jsonify({"msg": "Invalid latitude"}), 400
    if lon is not None:
        try:
            lon = float(lon)
            if not (-180 <= lon <= 180): raise ValueError
        except (ValueError, TypeError):
            return jsonify({"msg": "Invalid longitude"}), 400

    facility = BuildingFacility(
        campus_id=campus_id,
        building_id=building_id,
        floor_id=floor_id,
        facility_name=data['facility_name'],
        facility_type=data.get('facility_type'),
        description=data.get('description'),
        latitude=lat,
        longitude=lon,
        operating_hours=data.get('operating_hours'),
        accessibility_information=data.get('accessibility_information'),
        verification_status='Pending',
        is_active=data.get('is_active', True),
        created_by=current_user_id,
    )
    db.session.add(facility)
    db.session.commit()
    log_campus_activity(
        action='FACILITY_CREATE',
        campus_id=campus_id,
        user=current_user,
        status='SUCCESS',
        description=f'Facility created: {facility.facility_name}',
        old_values=None,
        new_values={'facility_id': facility.id, 'facility_name': facility.facility_name},
    )
    return jsonify(facility.to_dict()), 201


@buildings_bp.route('/facilities/<int:facility_id>', methods=['PUT', 'PATCH'])
@role_required(['Super Admin', 'Admin'])
def update_facility(facility_id):
    facility = BuildingFacility.query.get_or_404(facility_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not _can_manage_campus(current_user, facility.campus_id):
        return jsonify({"msg": "Forbidden"}), 403

    data = request.get_json() or {}
    if 'facility_name' in data: facility.facility_name = data['facility_name']
    if 'facility_type' in data: facility.facility_type = data['facility_type']
    if 'description' in data: facility.description = data['description']
    if 'operating_hours' in data: facility.operating_hours = data['operating_hours']
    if 'accessibility_information' in data: facility.accessibility_information = data['accessibility_information']
    if 'is_active' in data: facility.is_active = bool(data['is_active'])

    if 'building_id' in data:
        bid = data['building_id']
        if bid:
            b = Building.query.get(bid)
            if not b or b.campus_id != facility.campus_id:
                return jsonify({"msg": "Invalid building for this campus"}), 400
        facility.building_id = bid
    if 'floor_id' in data:
        fid = data['floor_id']
        if fid:
            fl = Floor.query.get(fid)
            if not fl:
                return jsonify({"msg": "Floor not found"}), 404
            bld = Building.query.get(fl.building_id)
            if not bld or bld.campus_id != facility.campus_id:
                return jsonify({"msg": "Invalid floor for this campus"}), 400
        facility.floor_id = fid

    if 'latitude' in data:
        val = data['latitude']
        if val is None or val == '':
            facility.latitude = None
        else:
            try:
                lat = float(val)
                if not (-90 <= lat <= 90): raise ValueError
                facility.latitude = lat
            except (ValueError, TypeError):
                return jsonify({"msg": "Invalid latitude"}), 400
    if 'longitude' in data:
        val = data['longitude']
        if val is None or val == '':
            facility.longitude = None
        else:
            try:
                lon = float(val)
                if not (-180 <= lon <= 180): raise ValueError
                facility.longitude = lon
            except (ValueError, TypeError):
                return jsonify({"msg": "Invalid longitude"}), 400

    db.session.commit()
    log_campus_activity(
        action='FACILITY_UPDATE',
        campus_id=facility.campus_id,
        user=current_user,
        status='SUCCESS',
        description=f'Facility updated: {facility.facility_name} (id={facility.id})',
        old_values=None,
        new_values={'facility_id': facility.id, 'facility_name': facility.facility_name},
    )
    return jsonify({"msg": "Facility updated successfully"}), 200


@buildings_bp.route('/facilities/<int:facility_id>', methods=['DELETE'])
@role_required(['Super Admin'])
def delete_facility(facility_id):
    facility = BuildingFacility.query.get_or_404(facility_id)
    current_user = User.query.get(get_jwt_identity())
    db.session.delete(facility)
    db.session.commit()
    log_campus_activity(
        action='FACILITY_DELETE',
        campus_id=facility.campus_id,
        user=current_user,
        status='SUCCESS',
        description=f'Facility deleted: {facility.facility_name} (id={facility.id})',
        old_values={'facility_id': facility.id, 'facility_name': facility.facility_name},
        new_values=None,
    )
    return jsonify({"msg": "Facility deleted successfully"}), 200


@buildings_bp.route('/facilities/<int:facility_id>/verify', methods=['PATCH'])
@role_required(['Super Admin', 'Admin'])
def verify_facility(facility_id):
    facility = BuildingFacility.query.get_or_404(facility_id)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not _can_manage_campus(current_user, facility.campus_id):
        return jsonify({"msg": "Forbidden"}), 403

    data = request.get_json() or {}
    status = data.get('status', 'Verified')
    if status not in VERIFICATION_STATUSES:
        return jsonify({"msg": f"Invalid status. Must be one of {VERIFICATION_STATUSES}"}), 400

    from datetime import datetime
    facility.verification_status = status
    facility.verified_by = current_user_id
    facility.verified_at = datetime.utcnow() if status == 'Verified' else None
    facility.rejection_reason = data.get('rejection_reason') if status == 'Rejected' else None
    facility.last_verification_update = datetime.utcnow()
    db.session.commit()
    log_verification_activity(
        action='FACILITY_VERIFY',
        campus_id=facility.campus_id,
        entity_type='Facility',
        entity_id=facility.id,
        user=current_user,
        status='SUCCESS',
        description=f'Facility verification: {facility.facility_name} -> {status}',
    )
    return jsonify({"msg": f"Facility {status.lower()}", "verification_status": facility.verification_status}), 200