from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, create_refresh_token, jwt_required, get_jwt_identity, get_jwt
from backend.app import db
from backend.app.models.user import User, Role, Token
from backend.app.services.audit_service import log_authentication_event
from functools import wraps

auth_bp = Blueprint('auth', __name__)

def role_required(role_names):
    def decorator(f):
        @wraps(f)
        @jwt_required()
        def decorated_function(*args, **kwargs):
            current_user_id = get_jwt_identity()
            user = User.query.get(current_user_id)
            if user and user.role and user.role.name in role_names:
                return f(*args, **kwargs)
            # Super Admin has access to all roles
            if user and user.role and user.role.name == 'Super Admin':
                return f(*args, **kwargs)
            return jsonify({"msg": "Forbidden"}), 403
        return decorated_function
    return decorator

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    email = data.get('email')
    username = data.get('username') or data.get('name')
    password = data.get('password')
    role_name = data.get('role') or 'student'
    # Normalize role name to match Role enum values
    role_name = role_name.capitalize()
    if role_name == 'Student':
        role_name = 'Student'
    elif role_name == 'Faculty':
        role_name = 'Faculty'
    elif role_name == 'Admin':
        role_name = 'Admin'
    if not email or not username or not password:
        return jsonify({"msg": "username/name, email and password are required"}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"msg": "Email already exists"}), 400

    role = Role.query.filter_by(name=role_name).first()
    if not role:
        role = Role.query.filter_by(name='Student').first()
    new_user = User(username=username, email=email, full_name=username, role_id=role.id)
    new_user.set_password(password)
    db.session.add(new_user)
    db.session.commit()
    log_authentication_event(
        action='USER_REGISTER',
        user=new_user,
        status='SUCCESS',
        description=f'User registered: {new_user.email}',
    )
    db.session.commit()
    return jsonify({"msg": "User created"}), 201

@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    current_user_id = get_jwt_identity()
    new_access_token = create_access_token(identity=str(current_user_id))
    user = User.query.get(current_user_id)
    log_authentication_event(
        action='AUTH_TOKEN_REFRESH',
        user=user,
        status='SUCCESS',
        description='Token refreshed',
    )
    db.session.commit()
    return jsonify(access_token=new_access_token, user=user.to_dict()), 200

@auth_bp.route('/logout', methods=['POST'])
@jwt_required(refresh=True)
def logout():
    refresh_token = request.args.get('token') or request.get_json().get('refresh_token', '') if request.get_json() else ''
    # Find the token record by jti
    jti = get_jwt()['jti']
    token = Token.query.filter_by(token=refresh_token).first()
    if not token:
        # Try to find by user identity
        user_id = get_jwt_identity()
        token = Token.query.filter_by(user_id=user_id, type='refresh', revoked=False).first()
    if token:
        token.revoked = True
        db.session.commit()
        log_authentication_event(
            action='AUTH_LOGOUT',
            user_id=get_jwt_identity(),
            status='SUCCESS',
            description='User logged out',
        )
        db.session.commit()
    return jsonify({"msg": "Logged out successfully"}), 200

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    identifier = data.get('username') or data.get('email')
    user = User.query.filter_by(username=identifier).first() if identifier else None
    if not user and identifier:
        user = User.query.filter_by(email=identifier).first()
    if user and user.check_password(data.get('password')):
        access_token = create_access_token(identity=str(user.id))
        refresh_token = create_refresh_token(identity=str(user.id))
        # Store refresh token in Token table
        from datetime import datetime, timedelta
        token_record = Token(
            user_id=user.id,
            token=refresh_token,
            type='refresh',
            expires_at=datetime.utcnow() + timedelta(days=30),
            revoked=False
        )
        db.session.add(token_record)
        db.session.commit()
        log_authentication_event(
            action='AUTH_LOGIN',
            user=user,
            status='SUCCESS',
            description=f'User logged in: {user.email}',
        )
        db.session.commit()
        return jsonify(access_token=access_token, refresh_token=refresh_token, user=user.to_dict()), 200
    # Log failed authentication attempt
    try:
        failed_user_id = get_jwt_identity()
    except RuntimeError:
        failed_user_id = None
    log_authentication_event(
        action='AUTH_LOGIN_FAILED',
        user_id=failed_user_id,
        status='FAILURE',
        description=f'Failed login attempt for {identifier or "unknown user"}',
    )
    db.session.commit()
    return jsonify({"msg": "Bad username or password"}), 401
