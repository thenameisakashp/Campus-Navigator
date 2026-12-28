from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from backend.app import db
from backend.app.models.notification import Notification

notifications_bp = Blueprint('notifications', __name__)


@notifications_bp.route('/', methods=['GET'])
@jwt_required()
def list_notifications():
    user_id = get_jwt_identity()
    page = request.args.get('page', 1, type=int)
    per_page = min(request.args.get('per_page', 50, type=int), 100)

    q = Notification.query.filter_by(user_id=user_id).order_by(Notification.created_at.desc())
    pagination = q.paginate(page=page, per_page=per_page, error_out=False)

    notifications = []
    for n in pagination.items:
        notifications.append({
            'id': n.id,
            'message': n.message,
            'is_read': n.is_read,
            'created_at': n.created_at.isoformat() if n.created_at else None,
        })

    return jsonify({
        'notifications': notifications,
        'page': page,
        'per_page': per_page,
        'total': pagination.total,
        'pages': pagination.pages,
    }), 200


@notifications_bp.route('/<int:notification_id>/read', methods=['POST'])
@jwt_required()
def mark_read(notification_id):
    user_id = get_jwt_identity()
    n = Notification.query.filter_by(id=notification_id, user_id=user_id).first_or_404()
    n.is_read = True
    db.session.commit()
    return jsonify({'msg': 'Notification marked as read'}), 200


@notifications_bp.route('/read-all', methods=['POST'])
@jwt_required()
def mark_all_read():
    user_id = get_jwt_identity()
    Notification.query.filter_by(user_id=user_id, is_read=False).update({'is_read': True})
    db.session.commit()
    return jsonify({'msg': 'All notifications marked as read'}), 200


def _create_notification(user_id, message):
    """Create a notification for a user, avoiding exact duplicates."""
    existing = Notification.query.filter_by(user_id=user_id, message=message).first()
    if existing:
        return existing
    n = Notification(user_id=user_id, message=message)
    db.session.add(n)
    db.session.flush()
    return n
