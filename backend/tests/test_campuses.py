import pytest
import backend.config
from backend.app import create_app, db
from backend.app.models.user import User, Role
from backend.app.models.location import Campus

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

            # Create Super Admin
            super_admin = User(username='superadmin', email='super@campus.edu', role_id=r_super.id)
            super_admin.set_password('password123')
            db.session.add(super_admin)
            db.session.commit()

            yield client
            db.session.remove()
            db.drop_all()

def test_create_campus(client):
    # Login as superadmin
    login_res = client.post('/api/auth/login', json={
        'username': 'superadmin',
        'password': 'password123'
    })
    token = login_res.get_json()['access_token']

    # Create Campus
    res = client.post('/api/campuses/', json={
        'name': 'Main Campus',
        'short_name': 'MAIN',
        'latitude': 12.9716,
        'longitude': 77.5946,
        'city': 'Bangalore'
    }, headers={'Authorization': f'Bearer {token}'})

    assert res.status_code == 201
    data = res.get_json()
    assert data['name'] == 'Main Campus'
    assert data['short_name'] == 'MAIN'

def test_list_campuses(client):
    res = client.get('/api/campuses/')
    assert res.status_code == 200
    data = res.get_json()
    assert 'campuses' in data
