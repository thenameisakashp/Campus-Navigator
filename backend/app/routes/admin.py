from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from backend.app import db
from backend.app.models.location import Location, LocationCategory
from backend.app.models.event import Event, EventCategory
from backend.app.models.gallery import GallerySubmission, GalleryLike, GalleryComment
from backend.app.models.notification import Notification
from backend.app.models.user import User
from backend.app.routes.auth import role_required
from datetime import datetime

admin_bp = Blueprint('admin', __name__)

@admin_bp.route('/locations', methods=['POST'])
@role_required(['Admin', 'Super Admin'])
def add_location():
    data = request.get_json()
    new_loc = Location(
        name=data['name'],
        category_id=data['category_id'],
        latitude=data['latitude'],
        longitude=data['longitude']
    )
    db.session.add(new_loc)
    db.session.commit()
    return jsonify({"msg": "Location added"}), 201

@admin_bp.route('/dashboard-stats', methods=['GET'])
@role_required(['Admin', 'Super Admin'])
def dashboard_stats():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    total_events = Event.query.count()
    published_events = Event.query.filter_by(is_published=True).count()
    pending_gallery = GallerySubmission.query.filter_by(status='pending').count()
    total_locations = Location.query.count()

    return jsonify({
        'total_events': total_events,
        'published_events': published_events,
        'pending_gallery': pending_gallery,
        'total_locations': total_locations,
    }), 200

@admin_bp.route('/events', methods=['GET'])
@role_required(['Admin', 'Super Admin'])
def list_events():
    page = request.args.get('page', 1, type=int)
    per_page = min(request.args.get('per_page', 20, type=int), 100)
    status = request.args.get('status', '').strip()
    published_only = request.args.get('published', 'true').lower() == 'true'

    q = Event.query
    if published_only:
        q = q.filter_by(is_published=True)
    if status:
        q = q.filter_by(status=status)

    pagination = q.order_by(Event.start_time.desc()).paginate(page=page, per_page=per_page, error_out=False)
    events = []
    for ev in pagination.items:
        cat = ev.category.name if ev.category else 'General'
        events.append({
            'id': ev.id,
            'title': ev.title,
            'description': ev.description,
            'category': cat,
            'start_time': ev.start_time.isoformat() if ev.start_time else None,
            'end_time': ev.end_time.isoformat() if ev.end_time else None,
            'date': ev.start_time.strftime('%b %d, %Y') if ev.start_time else '',
            'location': ev.location.name if ev.location else 'Campus Venue',
            'poster_url': ev.poster_url or '',
            'organizer': ev.organizer or 'GECH Admin',
            'registration_deadline': ev.registration_deadline.isoformat() if ev.registration_deadline else None,
            'capacity': ev.capacity,
            'is_published': bool(ev.is_published),
            'status': ev.status or 'upcoming',
        })

    return jsonify({
        'events': events,
        'page': page,
        'per_page': per_page,
        'total': pagination.total,
        'pages': pagination.pages,
    }), 200

@admin_bp.route('/events', methods=['POST'])
@role_required(['Admin', 'Super Admin'])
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
    return jsonify({
        'id': new_ev.id,
        'title': new_ev.title,
        'description': new_ev.description,
        'category': new_ev.category.name if new_ev.category else 'General',
        'start_time': new_ev.start_time.isoformat() if new_ev.start_time else None,
        'end_time': new_ev.end_time.isoformat() if new_ev.end_time else None,
        'date': new_ev.start_time.strftime('%b %d, %Y') if new_ev.start_time else '',
        'location': new_ev.location.name if new_ev.location else 'Campus Venue',
        'poster_url': new_ev.poster_url or '',
        'organizer': new_ev.organizer,
        'registration_deadline': new_ev.registration_deadline.isoformat() if new_ev.registration_deadline else None,
        'capacity': new_ev.capacity,
        'is_published': bool(new_ev.is_published),
        'status': new_ev.status or 'upcoming',
    }), 201

@admin_bp.route('/events/<int:event_id>', methods=['PUT', 'PATCH'])
@role_required(['Admin', 'Super Admin'])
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
    return jsonify({
        'id': ev.id,
        'title': ev.title,
        'description': ev.description,
        'category': ev.category.name if ev.category else 'General',
        'start_time': ev.start_time.isoformat() if ev.start_time else None,
        'end_time': ev.end_time.isoformat() if ev.end_time else None,
        'date': ev.start_time.strftime('%b %d, %Y') if ev.start_time else '',
        'location': ev.location.name if ev.location else 'Campus Venue',
        'poster_url': ev.poster_url or '',
        'organizer': ev.organizer,
        'registration_deadline': ev.registration_deadline.isoformat() if ev.registration_deadline else None,
        'capacity': ev.capacity,
        'is_published': bool(ev.is_published),
        'status': ev.status or 'upcoming',
    }), 200

@admin_bp.route('/events/<int:event_id>', methods=['DELETE'])
@role_required(['Admin', 'Super Admin'])
def delete_event(event_id):
    ev = Event.query.get_or_404(event_id)
    db.session.delete(ev)
    db.session.commit()
    return jsonify({'msg': 'Event cancelled successfully'}), 200

@admin_bp.route('/events/<int:event_id>/cancel', methods=['POST'])
@role_required(['Admin', 'Super Admin'])
def cancel_event(event_id):
    ev = Event.query.get_or_404(event_id)
    ev.status = 'cancelled'
    db.session.commit()
    return jsonify({'msg': 'Event cancelled successfully'}), 200

@admin_bp.route('/gallery/<int:submission_id>/moderate', methods=['POST'])
@role_required(['Admin', 'Super Admin'])
def moderate_gallery(submission_id: int):
    data = request.get_json()
    action = data.get('action')
    reason = data.get('reason', '')

    if not action:
        return jsonify({'error': 'action required'}), 400

    submission = GallerySubmission.query.get_or_404(submission_id)

    if action == 'approve':
        submission.status = 'approved'
        submission.rejection_reason = None
    elif action == 'reject':
        submission.status = 'rejected'
        submission.rejection_reason = reason or None
    else:
        return jsonify({'error': f'Invalid action: {action}'}), 400

    db.session.commit()
    return jsonify({'msg': f'Submission {action}d successfully'}), 200