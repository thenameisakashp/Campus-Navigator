from datetime import datetime
from backend.app import db

class EventCategory(db.Model):
    __tablename__ = 'event_categories'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), unique=True, nullable=False)
    events = db.relationship('Event', backref='category', lazy=True)

class Event(db.Model):
    __tablename__ = 'events'
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    start_time = db.Column(db.DateTime, nullable=False)
    end_time = db.Column(db.DateTime, nullable=False)
    location_id = db.Column(db.Integer, db.ForeignKey('locations.id'))
    category_id = db.Column(db.Integer, db.ForeignKey('event_categories.id'))
    poster_url = db.Column(db.String(255))
    organizer = db.Column(db.String(100))
    registration_deadline = db.Column(db.DateTime)
    capacity = db.Column(db.Integer) # null means unlimited
    is_published = db.Column(db.Boolean, default=False)
    status = db.Column(db.String(20), default='upcoming') # upcoming, ongoing, completed, cancelled
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    location = db.relationship('Location', backref='events', lazy='select')
    images = db.relationship('EventImage', backref='event', lazy=True, cascade='all, delete-orphan')
    registrations = db.relationship('EventRegistration', backref='event', lazy=True, cascade='all, delete-orphan')

class EventImage(db.Model):
    __tablename__ = 'event_images'
    id = db.Column(db.Integer, primary_key=True)
    image_url = db.Column(db.String(255), nullable=False)
    event_id = db.Column(db.Integer, db.ForeignKey('events.id'), nullable=False)

class EventRegistration(db.Model):
    __tablename__ = 'event_registrations'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    event_id = db.Column(db.Integer, db.ForeignKey('events.id'), nullable=False)
    registered_at = db.Column(db.DateTime, default=datetime.utcnow)
    status = db.Column(db.String(20), default='confirmed') # confirmed, cancelled

    __table_args__ = (db.UniqueConstraint('user_id', 'event_id', name='_user_event_uc'),)
