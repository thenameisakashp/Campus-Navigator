import pytest
from backend.app import create_app, db
from backend.app.models.user import User, Role

@pytest.fixture
def client():
    app = create_app()
    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    with app.test_client() as client:
        with app.app_context():
            db.drop_all()
            db.create_all()
            db.session.add(Role(name='Student'))
            db.session.add(Role(name='Admin'))
            db.session.add(Role(name='Faculty'))
            db.session.commit()
        yield client

def test_registration(client):
    res = client.post('/api/auth/register', json={
        'username': 'testuser',
        'email': 'test@example.com',
        'password': 'password123'
    })
    assert res.status_code == 201

def test_login(client):
    client.post('/api/auth/register', json={
        'username': 'testuser',
        'email': 'test@example.com',
        'password': 'password123'
    })
    res = client.post('/api/auth/login', json={
        'username': 'testuser',
        'password': 'password123'
    })
    assert res.status_code == 200
    assert 'access_token' in res.get_json()

def test_invalid_login(client):
    res = client.post('/api/auth/login', json={
        'username': 'nonexistent',
        'password': 'wrong'
    })
    assert res.status_code == 401

def test_duplicate_email(client):
    client.post('/api/auth/register', json={
        'username': 'user1',
        'email': 'test@example.com',
        'password': 'password123'
    })
    res = client.post('/api/auth/register', json={
        'username': 'user2',
        'email': 'test@example.com',
        'password': 'password123'
    })
    assert res.status_code == 400
