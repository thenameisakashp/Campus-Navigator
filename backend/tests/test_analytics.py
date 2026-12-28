import pytest
import backend.config
from backend.app import create_app, db
from backend.app.models.user import User, Role
from backend.app.models.location import Campus, Building, BuildingFacility
from backend.app.models.analytics import NavigationEvent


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

            admin_user = User(username='admin', email='admin@campus.edu', role_id=r_admin.id)
            admin_user.set_password('password123')
            db.session.add(admin_user)

            student_user = User(username='student', email='student@campus.edu', role_id=r_student.id)
            student_user.set_password('password123')
            db.session.add(student_user)
            db.session.commit()

            yield client
            db.session.remove()
            db.drop_all()


@pytest.fixture
def super_headers(client):
    res = client.post('/api/auth/login', json={'username': 'superadmin', 'password': 'password123'})
    token = res.get_json()['access_token']
    return {'Authorization': f'Bearer {token}'}


@pytest.fixture
def admin_headers(client):
    res = client.post('/api/auth/login', json={'username': 'admin', 'password': 'password123'})
    token = res.get_json()['access_token']
    return {'Authorization': f'Bearer {token}'}


@pytest.fixture
def student_headers(client):
    res = client.post('/api/auth/login', json={'username': 'student', 'password': 'password123'})
    token = res.get_json()['access_token']
    return {'Authorization': f'Bearer {token}'}


def test_user_analytics_accuracy(client, super_headers):
    """Verify user analytics counts match actual database records."""
    res = client.get('/api/admin/analytics/overview', headers=super_headers)
    assert res.status_code == 200
    data = res.get_json()
    u = data['users']
    assert u['total'] == 3
    assert u['students'] == 1
    assert u['faculty'] == 0
    assert u['admins'] == 2
    assert u['active'] == 3
    assert u['inactive'] == 0


def test_campus_analytics_accuracy(client, super_headers):
    """Verify campus analytics counts match actual database records."""
    res = client.get('/api/admin/analytics/overview', headers=super_headers)
    assert res.status_code == 200
    data = res.get_json()
    assert data['campuses']['total'] == 0


def test_building_analytics_accuracy(client, super_headers):
    """Verify building analytics counts match actual database records."""
    res = client.get('/api/admin/analytics/overview', headers=super_headers)
    assert res.status_code == 200
    data = res.get_json()
    b = data['buildings']
    assert b['total'] == 0
    assert b['verified'] == 0
    assert b['pending'] == 0
    assert b['rejected'] == 0


def test_facility_analytics_accuracy(client, super_headers):
    """Verify facility analytics counts match actual database records."""
    res = client.get('/api/admin/analytics/overview', headers=super_headers)
    assert res.status_code == 200
    data = res.get_json()
    f = data['facilities']
    assert f['total'] == 0


def test_navigation_event_creation(client, super_headers):
    """Navigation events can be recorded via POST /api/analytics/events."""
    res = client.post('/api/analytics/events', json={
        'event_type': 'Building Search',
        'source': 'Home',
        'destination': 'Science Hall'
    })
    assert res.status_code == 201
    assert res.get_json()['msg'] == 'recorded'
    assert res.get_json()['id'] is not None


def test_navigation_event_invalid_type(client):
    res = client.post('/api/analytics/events', json={'event_type': 'Invalid Event'})
    assert res.status_code == 400


def test_navigation_analytics_accuracy(client, super_headers):
    """Navigation analytics reflect actual recorded events."""
    client.post('/api/analytics/events', json={
        'event_type': 'Building Search',
        'source': 'Home',
        'destination': 'Science Hall'
    })
    client.post('/api/analytics/events', json={
        'event_type': 'Destination Search',
        'source': 'Home',
        'destination': 'Library'
    })
    res = client.get('/api/admin/analytics/navigation', headers=super_headers)
    assert res.status_code == 200
    data = res.get_json()
    assert data['total_events'] == 2
    dests = {d['destination']: d['count'] for d in data['top_destinations']}
    assert dests.get('Science Hall') == 1
    assert dests.get('Library') == 1


def test_date_range_filtering(client, super_headers):
    """Date range filtering is accepted without error."""
    res = client.get(
        '/api/admin/analytics/overview?start_date=2026-01-01&end_date=2026-12-31',
        headers=super_headers
    )
    assert res.status_code == 200


def test_admin_campus_restriction(client, admin_headers):
    """Admin role can access analytics for assigned campuses."""
    res = client.get('/api/admin/analytics/overview', headers=admin_headers)
    assert res.status_code == 200


def test_student_forbidden(client, student_headers):
    """Students cannot access administrative analytics."""
    res = client.get('/api/admin/analytics/overview', headers=student_headers)
    assert res.status_code == 403


def test_csv_export(client, super_headers):
    """CSV export returns a downloadable file with real data."""
    res = client.get('/api/admin/analytics/export?format=csv&report_type=overview', headers=super_headers)
    assert res.status_code == 200
    assert 'text/csv' in res.content_type
    assert 'Total Users' in res.data.decode('utf-8')


def test_xlsx_export(client, super_headers):
    """Excel export returns a downloadable spreadsheet."""
    res = client.get('/api/admin/analytics/export?format=xlsx&report_type=overview', headers=super_headers)
    assert res.status_code == 200
    assert 'spreadsheetml' in res.content_type


def test_pdf_export(client, super_headers):
    """PDF export returns a downloadable PDF document."""
    res = client.get('/api/admin/analytics/export?format=pdf&report_type=overview', headers=super_headers)
    assert res.status_code == 200
    assert 'application/pdf' in res.content_type


def test_export_forbidden(client, student_headers):
    """Students cannot export reports."""
    res = client.get('/api/admin/analytics/export?format=csv', headers=student_headers)
    assert res.status_code == 403
