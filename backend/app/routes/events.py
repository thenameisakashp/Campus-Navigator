from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime
from backend.app import db
from backend.app.models.event import Event, EventCategory, EventRegistration
from backend.app.models.user import User
from backend.app.routes.auth import role_required

events_bp = Blueprint('events', __name__)

def _event_payload(ev, user_id=None):
    category_name = ev.category.name if ev.category else 'General'
    location_name = ev.location.name if ev.location else 'Campus Venue'

    registered = False
    if user_id:
        reg = EventRegistration.query.filter_by(user_id=user_id, event_id=ev.id, status='confirmed').first()
        registered = bool(reg)

    confirmed_count = EventRegistration.query.filter_by(event_id=ev.id, status='confirmed').count()

    return {
        'id': ev.id,
        'title': ev.title,
        'description': ev.description,
        'category': category_name,
        'category_id': ev.category_id,
        'start_time': ev.start_time.isoformat() if ev.start_time else None,
        'end_time': ev.end_time.isoformat() if ev.end_time else None,
        'date': ev.start_time.strftime('%b %d, %Y') if ev.start_time else '',
        'time': ev.start_time.strftime('%I:%M %p') if ev.start_time else '',
        'location': location_name,
        'location_id': ev.location_id,
        'poster_url': ev.poster_url or 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?w=800&q=80',
        'organizer': ev.organizer or 'GECH Student Affairs',
        'registration_deadline': ev.registration_deadline.isoformat() if ev.registration_deadline else None,
        'capacity': ev.capacity,
        'registered_count': confirmed_count,
        'is_published': bool(ev.is_published),
        'status': ev.status or 'upcoming',
        'is_registered': registered,
    }

@events_bp.route('/', methods=['GET'])
def get_events():
    category_id = request.args.get('category_id', type=int)
    search = request.args.get('search', '').strip()
    status = request.args.get('status', '').strip()
    published_only = request.args.get('published', 'true').lower() == 'true'

    user_id = None
    try:
        from flask_jwt_extended import verify_jwt_in_request
        verify_jwt_in_request(optional=True)
        user_id = get_jwt_identity()
    except Exception:
        pass

    q = Event.query
    if published_only:
        q = q.filter_by(is_published=True)
    if category_id:
        q = q.filter_by(category_id=category_id)
    if status:
        q = q.filter_by(status=status)
    if search:
        q = q.filter(Event.title.ilike(f'%{search}%') | Event.description.ilike(f'%{search}%'))

    events = q.order_by(Event.start_time.asc()).all()
    return jsonify([_event_payload(ev, user_id) for ev in events]), 200

@events_bp.route('/categories', methods=['GET'])
def get_event_categories():
    cats = EventCategory.query.all()
    return jsonify([{'id': c.id, 'name': c.name} for c in cats]), 200

@events_bp.route('/<int:event_id>', methods=['GET'])
def get_event(event_id):
    ev = Event.query.get_or_404(event_id)
    user_id = None
    try:
        from flask_jwt_extended import verify_jwt_in_request
        verify_jwt_in_request(optional=True)
        user_id = get_jwt_identity()
    except Exception:
        pass
    return jsonify(_event_payload(ev, user_id)), 200

@events_bp.route('/', methods=['POST'])
@role_required(['Admin'])
def create_event():
    data = request.get_json()
    try:
        start_time = datetime.fromisoformat(data['start_time'])
        end_time = datetime.fromisoformat(data['end_time'])
        reg_deadline = datetime.fromisoformat(data['registration_deadline']) if data.get('registration_deadline') else None
    except (KeyError, ValueError) as e:
        return jsonify({'error': f'Invalid date format or missing fields: {str(e)}'}), 400

    new_ev = Event(
        title=data['title'],
        description=data.get('description'),
        start_time=start_time,
        end_time=end_time,
        location_id=data.get('location_id'),
        category_id=data.get('category_id', 1),
        poster_url=data.get('poster_url'),
        organizer=data.get('organizer', 'GECH Admin'),
        registration_deadline=reg_deadline,
        capacity=data.get('capacity'),
        is_published=data.get('is_published', True),
        status=data.get('status', 'upcoming')
    )
    db.session.add(new_ev)
    db.session.commit()
    return jsonify(_event_payload(new_ev)), 201

@events_bp.route('/<int:event_id>', methods=['PUT', 'PATCH'])
@role_required(['Admin'])
def update_event(event_id):
    ev = Event.query.get_or_404(event_id)
    data = request.get_json()

    if 'title' in data: ev.title = data['title']
    if 'description' in data: ev.description = data['description']
    if 'start_time' in data: ev.start_time = datetime.fromisoformat(data['start_time'])
    if 'end_time' in data: ev.end_time = datetime.fromisoformat(data['end_time'])
    if 'location_id' in data: ev.location_id = data['location_id']
    if 'category_id' in data: ev.category_id = data['category_id']
    if 'poster_url' in data: ev.poster_url = data['poster_url']
    if 'organizer' in data: ev.organizer = data['organizer']
    if 'registration_deadline' in data:
        ev.registration_deadline = datetime.fromisoformat(data['registration_deadline']) if data['registration_deadline'] else None
    if 'capacity' in data: ev.capacity = data['capacity']
    if 'is_published' in data: ev.is_published = data['is_published']
    if 'status' in data: ev.status = data['status']

    db.session.commit()
    return jsonify(_event_payload(ev)), 200

@events_bp.route('/<int:event_id>', methods=['DELETE'])
@role_required(['Admin'])
def delete_event(event_id):
    ev = Event.query.get_or_404(event_id)
    db.session.delete(ev)
    db.session.commit()
    return jsonify({'msg': 'Event deleted successfully'}), 200

@events_bp.route('/<int:event_id>/register', methods=['POST'])
@jwt_required()
def register_event(event_id):
    user_id = get_jwt_identity()
    ev = Event.query.get_or_404(event_id)

    if not ev.is_published:
        return jsonify({'error': 'Cannot register for unpublished events'}), 400
    if ev.status == 'cancelled':
        return jsonify({'error': 'Event has been cancelled'}), 400
    if ev.registration_deadline and datetime.utcnow() > ev.registration_deadline:
        return jsonify({'error': 'Registration deadline has passed'}), 400

    # Check capacity
    if ev.capacity:
        confirmed_count = EventRegistration.query.filter_by(event_id=ev.id, status='confirmed').count()
        if confirmed_count >= ev.capacity:
            return jsonify({'error': 'Event is at full capacity'}), 400

    existing = EventRegistration.query.filter_by(user_id=user_id, event_id=ev.id).first()
    if existing:
        if existing.status == 'confirmed':
            return jsonify({'error': 'Already registered for this event'}), 400
        else:
            existing.status = 'confirmed'
            existing.registered_at = datetime.utcnow()
            db.session.commit()
            return jsonify({'msg': 'Successfully re-registered for event'}), 200

    reg = EventRegistration(user_id=user_id, event_id=ev.id, status='confirmed')
    db.session.add(reg)
    db.session.commit()
    return jsonify({'msg': 'Successfully registered for event'}), 201

@events_bp.route('/<int:event_id>/register', methods=['DELETE'])
@jwt_required()
def cancel_registration(event_id):
    user_id = get_jwt_identity()
    ev = Event.query.get_or_404(event_id)

    reg = EventRegistration.query.filter_by(user_id=user_id, event_id=ev.id).first()
    if not reg or reg.status != 'confirmed':
        return jsonify({'error': 'Active registration not found'}), 404

    reg.status = 'cancelled'
    db.session.commit()
    return jsonify({'msg': 'Registration cancelled successfully'}), 200
