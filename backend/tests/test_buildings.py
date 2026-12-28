import pytest
import backend.config
from backend.app import create_app, db
from backend.app.models.user import User, Role
from backend.app.models.location import Campus

class TestConfig:
    TESTING = True
    SQLALCHEMY_DATABASE_URI = 'sqlite:///:memory:'
    SECRET_KEY = 'test-secret-key-long-enough'
    JWT_SECRET_KEY = 'test-jwt-secret-key-long-enough'
    SQLALCHEMY_TRACK_MODIFICATIONS = False

@pytest.fixture
def client():
    app = create_app(TestConfig)
    with app.test_client() as client:
        with app.app_context():
            db.create_all()
            r_super = Role(name='Super Admin', description='Super Administrator')
            r_admin = Role(name='Admin', description='Administrator')
            r_student = Role(name='Student', description='Student')
            db.session.add_all([r_super, r_admin, r_student])
            db.session.commit()

            super_admin = User(username='superadmin', email='super@campus.edu', role_id=r_super.id)
            super_admin.set_password('password123')
            db.session.add(super_admin)
            db.session.commit()

            yield client
            db.session.remove()
            db.drop_all()

@pytest.fixture
def auth_headers(client):
    res = client.post('/api/auth/login', json={'username': 'superadmin', 'password': 'password123'})
    token = res.get_json()['access_token']
    return {'Authorization': f'Bearer {token}'}

@pytest.fixture
def sample_campus(client, auth_headers):
    res = client.post('/api/campuses/', json={
        'name': 'Test Campus',
        'short_name': 'TC',
        'latitude': 12.9716,
        'longitude': 77.5946
    }, headers=auth_headers)
    return res.get_json()['id']

def test_building_crud_and_rooftop(client, auth_headers, sample_campus):
    # Create building with rooftop coordinates
    res = client.post(f'/api/v1/campuses/{sample_campus}/buildings', json={
        'building_name': 'Engineering Block',
        'building_code': 'ENG',
        'latitude': 12.9720,
        'longitude': 77.5950,
        'rooftop_latitude': 12.9722,
        'rooftop_longitude': 77.5952,
        'building_category': 'Academic'
    }, headers=auth_headers)
    assert res.status_code == 201
    data = res.get_json()
    assert data['building_name'] == 'Engineering Block'
    assert data['rooftop_latitude'] == 12.9722
    assert data['verification_status'] == 'Pending'
    building_id = data['id']

    # Get building detail
    res = client.get(f'/api/v1/buildings/{building_id}')
    assert res.status_code == 200
    assert res.get_json()['building_code'] == 'ENG'

    # Verify building
    res = client.patch(f'/api/v1/buildings/{building_id}/verify', json={'status': 'Verified'}, headers=auth_headers)
    assert res.status_code == 200
    assert res.get_json()['verification_status'] == 'Verified'

def test_floor_room_hierarchy(client, auth_headers, sample_campus):
    # Create building
    b_res = client.post(f'/api/v1/campuses/{sample_campus}/buildings', json={
        'building_name': 'Science Hall', 'latitude': 12.0, 'longitude': 77.0
    }, headers=auth_headers)
    b_id = b_res.get_json()['id']

    # Create floor
    f_res = client.post(f'/api/v1/buildings/{b_id}/floors', json={
        'floor_number': 1, 'floor_name': 'First Floor'
    }, headers=auth_headers)
    assert f_res.status_code == 201
    f_id = f_res.get_json()['id']

    # Create room
    r_res = client.post(f'/api/v1/floors/{f_id}/rooms', json={
        'room_number': '101', 'room_name': 'Physics Lab', 'room_type': 'Lab'
    }, headers=auth_headers)
    assert r_res.status_code == 201
    assert r_res.get_json()['room_number'] == '101'

    # Duplicate room number test
    r_dup = client.post(f'/api/v1/floors/{f_id}/rooms', json={
        'room_number': '101', 'room_name': 'Duplicate Lab'
    }, headers=auth_headers)
    assert r_dup.status_code == 400

def test_facility_and_department(client, auth_headers, sample_campus):
    dept_res = client.post(f'/api/v1/campuses/{sample_campus}/departments', json={
        'department_name': 'Mathematics', 'department_code': 'MATH'
    }, headers=auth_headers)
    assert dept_res.status_code == 201

    fac_res = client.post('/api/v1/facilities', json={
        'campus_id': sample_campus, 'facility_name': 'Cafeteria', 'facility_type': 'Cafe'
    }, headers=auth_headers)
    assert fac_res.status_code == 201
    assert fac_res.get_json()['facility_name'] == 'Cafeteria'
