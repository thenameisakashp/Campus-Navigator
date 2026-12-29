from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from backend.app import db
from backend.app.models.user import User, Role
from backend.app.services.audit_service import log_user_activity, log_action
from backend.app.routes.auth import role_required
from sqlalchemy import or_

users_bp = Blueprint('users', __name__)

@users_bp.route('/', methods=['GET'])
@role_required(['Admin', 'Super Admin'])
def list_users():
    page = request.args.get('page', 1, type=int)
    per_page = min(request.args.get('per_page', 20, type=int), 100)
    search = request.args.get('search', '').strip()
    role_filter = request.args.get('role', '').strip()
    status_filter = request.args.get('status', '').strip()

    q = User.query
    if search:
        q = q.filter(or_(User.full_name.ilike(f'%{search}%'), User.email.ilike(f'%{search}%'), User.username.ilike(f'%{search}%')))
    if role_filter:
        role = Role.query.filter_by(name=role_filter).first()
        if role:
            q = q.filter_by(role_id=role.id)
    if status_filter:
        if status_filter.lower() == 'active':
            q = q.filter_by(is_active=True)
        elif status_filter.lower() == 'inactive':
            q = q.filter_by(is_active=False)

    pagination = q.order_by(User.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)

    users = []
    for u in pagination.items:
        users.append({
            'id': u.id,
            'username': u.username,
            'name': u.full_name or u.username,
            'email': u.email,
            'role': u.role.name if u.role else None,
            'is_active': u.is_active,
            'created_at': u.created_at.isoformat() if u.created_at else None,
            'last_login': u.last_login.isoformat() if u.last_login else None,
        })

    return jsonify({
        'users': users,
        'page': page,
        'per_page': per_page,
        'total': pagination.total,
        'pages': pagination.pages,
    }), 200

@users_bp.route('/<int:user_id>', methods=['GET'])
@jwt_required()
def get_user(user_id):
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    if not current_user:
        return jsonify({"msg": "Unauthorized"}), 401

    if current_user.id != user_id and current_user.role.name not in ['Admin', 'Super Admin']:
        return jsonify({"msg": "Forbidden"}), 403

    user = User.query.get_or_404(user_id)
    return jsonify({
        'id': user.id,
        'username': user.username,
        'name': user.full_name or user.username,
        'email': user.email,
        'role': user.role.name if user.role else None,
        'is_active': user.is_active,
        'created_at': user.created_at.isoformat() if user.created_at else None,
        'last_login': user.last_login.isoformat() if user.last_login else None,
    }), 200

@users_bp.route('/<int:user_id>', methods=['PUT', 'PATCH'])
@role_required(['Admin', 'Super Admin'])
def update_user(user_id):
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    user = User.query.get_or_404(user_id)
    data = request.get_json() or {}

    # Capture old values before modification
    old_values = {
        'full_name': user.full_name,
        'email': user.email,
        'username': user.username,
        'role': user.role.name if user.role else None,
        'is_active': user.is_active,
    }

    # Prevent self-modification of role
    if user.id == current_user.id and 'role' in data:
        return jsonify({"msg": "Cannot modify your own role"}), 403

    # Prevent Admin from creating/modifying Super Admin accounts
    if current_user.role.name == 'Admin':
        if 'role' in data and data['role'] == 'Super Admin':
            return jsonify({"msg": "Admins cannot assign Super Admin role"}), 403
        if user.role and user.role.name == 'Super Admin':
            return jsonify({"msg": "Admins cannot modify Super Admin accounts"}), 403

    if 'full_name' in data or 'name' in data:
        user.full_name = data.get('full_name') or data.get('name')
    if 'email' in data:
        if User.query.filter(User.id != user_id, User.email == data['email']).first():
            return jsonify({"msg": "Email already exists"}), 400
        user.email = data['email']
    if 'username' in data:
        if User.query.filter(User.id != user_id, User.username == data['username']).first():
            return jsonify({"msg": "Username already exists"}), 400
        user.username = data['username']
    if 'role' in data:
        role = Role.query.filter_by(name=data['role']).first()
        if not role:
            return jsonify({"msg": "Invalid role"}), 400
        user.role_id = role.id

    db.session.commit()
    new_values = {
        'full_name': user.full_name,
        'email': user.email,
        'username': user.username,
        'role': user.role.name if user.role else None,
        'is_active': user.is_active,
    }
    log_user_activity(
        action='USER_UPDATE',
        user=current_user,
        target_user=user,
        status='SUCCESS',
        description=f'User updated: {user.email}',
        old_values=old_values,
        new_values=new_values,
    )
    db.session.commit()
    return jsonify({
        'id': user.id,
        'username': user.username,
        'name': user.full_name or user.username,
        'email': user.email,
        'role': user.role.name if user.role else None,
        'is_active': user.is_active,
    }), 200

@users_bp.route('/<int:user_id>/status', methods=['PATCH'])
@role_required(['Admin', 'Super Admin'])
def toggle_user_status(user_id):
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)
    user = User.query.get_or_404(user_id)
    data = request.get_json() or {}

    # Prevent self-deactivation
    if user.id == current_user.id:
        return jsonify({"msg": "Cannot deactivate your own account"}), 403

    # Protect last active Super Admin
    if user.role and user.role.name == 'Super Admin' and user.is_active:
        active_super_admins = User.query.join(Role).filter(Role.name == 'Super Admin', User.is_active == True).count()
        if active_super_admins <= 1:
            return jsonify({"msg": "Cannot deactivate the last active Super Admin"}), 403

    # Admin cannot deactivate Super Admin
    if current_user.role.name == 'Admin' and user.role and user.role.name == 'Super Admin':
        return jsonify({"msg": "Admins cannot deactivate Super Admin accounts"}), 403

    if 'is_active' in data:
        user.is_active = bool(data['is_active'])
    else:
        user.is_active = not user.is_active

    db.session.commit()
    log_user_activity(
        action='USER_TOGGLE_STATUS',
        user=current_user,
        target_user=user,
        status='SUCCESS',
        description=f'User status toggled: {user.email} -> {"active" if user.is_active else "inactive"}',
        old_values={'is_active': not user.is_active},
        new_values={'is_active': user.is_active},
    )
    db.session.commit()
    return jsonify({'id': user.id, 'is_active': user.is_active}), 200

@users_bp.route('/<int:user_id>', methods=['DELETE'])
@role_required(['Super Admin'])
def delete_user(user_id):
    current_user_id = get_jwt_identity()
    user = User.query.get_or_404(user_id)

    if user.id == current_user_id:
        return jsonify({"msg": "Cannot delete your own account"}), 403

    # Protect last active Super Admin
    if user.role and user.role.name == 'Super Admin' and user.is_active:
        active_super_admins = User.query.join(Role).filter(Role.name == 'Super Admin', User.is_active == True).count()
        if active_super_admins <= 1:
            return jsonify({"msg": "Cannot delete the last active Super Admin"}), 403

    db.session.delete(user)
    db.session.commit()
    log_user_activity(
        action='USER_DELETE',
        user=current_user,
        target_user=user,
        status='SUCCESS',
        description=f'User deleted: {user.email}',
        old_values={
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'role': user.role.name if user.role else None,
        },
        new_values=None,
    )
    db.session.commit()
    return jsonify({"msg": "User deleted successfully"}), 200

@users_bp.route('/stats', methods=['GET'])
@role_required(['Admin', 'Super Admin'])
def user_stats():
    total = User.query.count()
    active = User.query.filter_by(is_active=True).count()
    inactive = User.query.filter_by(is_active=False).count()

    role_counts = {}
    for role in Role.query.all():
        role_counts[role.name] = User.query.filter_by(role_id=role.id).count()

    return jsonify({
        'total': total,
        'active': active,
        'inactive': inactive,
        'roles': role_counts,
    }), 200