"""Backend tests for Phase 6.7 - Audit Logging & Admin Activity Monitoring.

Covers: login logging, failed login, logout, user creation, role modification,
campus/building verification logging, filtering, pagination, campus isolation,
Super Admin access, student denial, immutability, redaction, CSV/xlsx/pdf export.
"""

import pytest
import backend.config
from backend.app import create_app, db
from backend.app.models.user import User, Role
from backend.app.models.location import Campus, Building


class TestConfig:
    TESTING = True
    SQLALCHEMY_DATABASE_URI = 'sqlite:///:memory:'
    SECRET_KEY = 'test-secret'
    JWT_SECRET_KEY = 'test-jwt-secret'
    SQLALCHEMY_TRACK_MODIFICATIONS = False


@pytest.fixture
def client():
    app = create_app(TestConfig)
    with app.test_client() as client:
        with app.app_context():
            db.create_all()

            # Create roles
            r_super = Role(name='Super Admin', description='Super Administrator')
            r_admin = Role(name='Admin', description='Administrator')
            r_student = Role(name='Student', description='Student')
            db.session.add_all([r_super, r_admin, r_student])
            db.session.commit()

            # Create users
            super_admin = User(username='superadmin', email='super@campus.edu', role_id=r_super.id)
            super_admin.set_password('password123')
            admin = User(username='admin', email='admin@campus.edu', role_id=r_admin.id)
            admin.set_password('password123')
            student = User(username='student', email='student@campus.edu', role_id=r_student.id)
            student.set_password('password123')
            db.session.add_all([super_admin, admin, student])
            db.session.commit()

            # Create campuses
            campus_a = Campus(
                name='Main Campus', short_name='MAIN',
                latitude=12.9716, longitude=77.5946, city='Bangalore'
            )
            campus_b = Campus(
                name='North Campus', short_name='NORTH',
                latitude=13.0827, longitude=80.2707, city='Chennai'
            )
            db.session.add_all([campus_a, campus_b])
            db.session.commit()

            # Admin manages campus A only
            campus_a.administrators.append(admin)
            db.session.commit()

            yield client
            db.session.remove()
            db.drop_all()


def _login(client, username='superadmin', password='password123'):
    return client.post('/api/auth/login', json={
        'username': username, 'password': password
    })


def _token(client, username='superadmin', password='password123', refresh=False):
    res = _login(client, username, password)
    data = res.get_json()
    return data.get('refresh_token') if refresh else data.get('access_token')


# ---------------- Auth logging ----------------

def test_login_logged(client):
    token = _token(client)
    assert token is not None

    res = client.get('/api/admin/audit-logs/', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200
    logs = res.get_json()['audit_logs']
    login_logs = [l for l in logs if l['action'] == 'AUTH_LOGIN']
    assert len(login_logs) >= 1
    assert login_logs[0]['status'] == 'SUCCESS'
    assert login_logs[0]['entity_type'] == 'USER'


def test_failed_login_logged(client):
    token = _token(client)

    # Failed login: no Authorization header (invalid credentials)
    client.post('/api/auth/login', json={
        'username': 'superadmin', 'password': 'wrongpassword'
    })

    res = client.get('/api/admin/audit-logs/', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200
    logs = res.get_json()['audit_logs']
    failed = [l for l in logs if l['action'] == 'AUTH_LOGIN_FAILED']
    assert len(failed) >= 1
    assert failed[0]['status'] == 'FAILURE'


def test_logout_logged(client):
    refresh_token = _token(client, refresh=True)

    client.post('/api/auth/logout', json={'refresh_token': refresh_token},
                headers={'Authorization': f'Bearer {refresh_token}'})

    access_token = _token(client)
    res = client.get('/api/admin/audit-logs/', headers={'Authorization': f'Bearer {access_token}'})
    assert res.status_code == 200
    logs = res.get_json()['audit_logs']
    logout_logs = [l for l in logs if l['action'] == 'AUTH_LOGOUT']
    assert len(logout_logs) >= 1
    assert logout_logs[0]['status'] == 'SUCCESS'


# ---------------- User creation / role modification ----------------

def test_user_creation_logged(client):
    token = _token(client)

    res = client.post('/api/auth/register', json={
        'username': 'newuser', 'email': 'new@campus.edu', 'password': 'password123', 'role': 'Student'
    }, headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 201

    res = client.get('/api/admin/audit-logs/', headers={'Authorization': f'Bearer {token}'})
    logs = res.get_json()['audit_logs']
    register_logs = [l for l in logs if l['action'] == 'USER_REGISTER']
    assert len(register_logs) >= 1


def test_role_modification_logged(client):
    token = _token(client)

    # Create a student user first via register
    res = client.post('/api/auth/register', json={
        'username': 'roleuser', 'email': 'role@campus.edu', 'password': 'password123', 'role': 'Student'
    }, headers={'Authorization': f'Bearer {token}'})
    created_id = res.get_json().get('id') or User.query.filter_by(username='roleuser').first().id

    # Promote to Admin
    res = client.put(f'/api/users/{created_id}', json={
        'role': 'Admin'
    }, headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200

    res = client.get('/api/admin/audit-logs/', headers={'Authorization': f'Bearer {token}'})
    logs = res.get_json()['audit_logs']
    updates = [l for l in logs if l['action'] == 'USER_UPDATE']
    assert len(updates) >= 1
    assert updates[0]['entity_type'] == 'USER'


# ---------------- Campus / building verification logging ----------------

def test_campus_create_logged(client):
    token = _token(client)

    res = client.post('/api/campuses/', json={
        'name': 'Test Campus', 'short_name': 'TEST',
        'latitude': 11.0168, 'longitude': 76.9558, 'city': 'Mysore'
    }, headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 201

    res = client.get('/api/admin/audit-logs/', headers={'Authorization': f'Bearer {token}'})
    logs = res.get_json()['audit_logs']
    campus_logs = [l for l in logs if l['action'] == 'CAMPUS_CREATE']
    assert len(campus_logs) >= 1


def test_building_create_and_verify_logged(client):
    token = _token(client)

    # Create a building on campus 1 (Main Campus). Buildings blueprint is mounted at /api/v1.
    res = client.post('/api/v1/campuses/1/buildings', json={
        'building_name': 'Science Block', 'building_code': 'SCI',
        'latitude': 12.9716, 'longitude': 77.5946,
        'building_category': 'academic'
    }, headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 201

    # Verify the building
    res = client.patch('/api/v1/buildings/1/verify', json={
        'status': 'Verified'
    }, headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200

    res = client.get('/api/admin/audit-logs/', headers={'Authorization': f'Bearer {token}'})
    logs = res.get_json()['audit_logs']
    building_logs = [l for l in logs if l['action'] in ('BUILDING_CREATE', 'BUILDING_VERIFY')]
    assert any(l['action'] == 'BUILDING_CREATE' for l in building_logs)
    assert any(l['action'] == 'BUILDING_VERIFY' for l in building_logs)


# ---------------- Filtering ----------------

def test_filter_by_action(client):
    token = _token(client)

    # Generate a login log
    _login(client)

    res = client.get('/api/admin/audit-logs/?action=AUTH_LOGIN', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200
    logs = res.get_json()['audit_logs']
    assert all(l['action'] == 'AUTH_LOGIN' for l in logs)


def test_filter_by_status(client):
    token = _token(client)

    # Generate a failed login
    client.post('/api/auth/login', json={
        'username': 'superadmin', 'password': 'wrongpassword'
    }, headers={'Authorization': f'Bearer {token}'})

    res = client.get('/api/admin/audit-logs/?status=FAILURE', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200
    logs = res.get_json()['audit_logs']
    assert all(l['status'] == 'FAILURE' for l in logs)


def test_filter_by_entity_type(client):
    token = _token(client)

    res = client.get('/api/admin/audit-logs/?entity_type=USER', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200
    logs = res.get_json()['audit_logs']
    assert all(l['entity_type'] == 'USER' for l in logs)


def test_search_filter(client):
    token = _token(client)

    res = client.get('/api/admin/audit-logs/?search=login', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200
    logs = res.get_json()['audit_logs']
    assert len(logs) >= 1


# ---------------- Pagination ----------------

def test_pagination(client):
    token = _token(client)

    # Create several logs by logging in multiple times
    for _ in range(5):
        _login(client)

    res = client.get('/api/admin/audit-logs/?page=1&per_page=3', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200
    data = res.get_json()
    assert len(data['audit_logs']) <= 3
    assert 'total' in data
    assert 'page' in data
    assert 'per_page' in data
    assert 'pages' in data


# ---------------- Campus isolation ----------------

def test_admin_campus_scoped(client):
    """Admin can only see logs for their managed campus."""
    token = _token(client, username='admin', password='password123')

    res = client.get('/api/admin/audit-logs/', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200
    # Admin should get a 200 (not 403) with campus-scoped results
    logs = res.get_json()['audit_logs']
    # All returned logs should belong to campus 1 (managed by admin)
    for log in logs:
        assert log['campus_id'] in (1, None)


def test_super_admin_sees_all(client):
    """Super Admin sees system-wide logs."""
    token = _token(client)

    res = client.get('/api/admin/audit-logs/', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200


# ---------------- Student denial ----------------

def test_student_denied(client):
    token = _token(client, username='student', password='password123')

    res = client.get('/api/admin/audit-logs/', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 403


# ---------------- Immutability ----------------

def test_no_modify_endpoint(client):
    """There is no endpoint to modify or delete audit logs (append-only)."""
    token = _token(client)

    res = client.get('/api/admin/audit-logs/', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200
    logs = res.get_json()['audit_logs']
    if logs:
        log_id = logs[0]['id']
        # PUT/PATCH/DELETE should not exist on audit log resource
        res_put = client.put(f'/api/admin/audit-logs/{log_id}', headers={'Authorization': f'Bearer {token}'})
        assert res_put.status_code in (404, 405)


# ---------------- Redaction ----------------

def test_password_redacted(client):
    """Passwords must never appear in audit log old_values/new_values."""
    token = _token(client)

    res = client.put('/api/users/1', json={
        'password': 'shouldnotappear',
        'email': 'changed@campus.edu'
    }, headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200

    res = client.get('/api/admin/audit-logs/', headers={'Authorization': f'Bearer {token}'})
    logs = res.get_json()['audit_logs']
    user_update = [l for l in logs if l['action'] == 'USER_UPDATE']
    for log in user_update:
        for field in ('old_values', 'new_values'):
            val = log[field]
            if isinstance(val, dict):
                assert 'shouldnotappear' not in str(val)


# ---------------- Export ----------------

def test_export_csv(client):
    token = _token(client)

    res = client.get('/api/admin/audit-logs/export?format=csv', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200
    assert res.headers['Content-Type'] == 'text/csv'
    assert b'Id' in res.data


def test_export_xlsx(client):
    token = _token(client)

    res = client.get('/api/admin/audit-logs/export?format=xlsx', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200
    assert 'spreadsheetml' in res.headers['Content-Type']


def test_export_pdf(client):
    token = _token(client)

    res = client.get('/api/admin/audit-logs/export?format=pdf', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 200
    assert res.headers['Content-Type'] == 'application/pdf'


def test_export_unsupported_format(client):
    token = _token(client)

    res = client.get('/api/admin/audit-logs/export?format=json', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 400
