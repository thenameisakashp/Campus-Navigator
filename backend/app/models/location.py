from datetime import datetime
from backend.app import db


class Campus(db.Model):
    """Represents an institution/campus. Supports multi-institution future."""
    __tablename__ = 'campuses'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    short_name = db.Column(db.String(50), unique=True, nullable=False)
    description = db.Column(db.Text)
    institution_name = db.Column(db.String(200))
    address = db.Column(db.String(500))
    city = db.Column(db.String(100))
    state = db.Column(db.String(100))
    country = db.Column(db.String(100), default='India')
    postal_code = db.Column(db.String(20))
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    boundary_coordinates = db.Column(db.Text) # JSON string of [lat, lng] pairs
    contact_email = db.Column(db.String(120))
    contact_phone = db.Column(db.String(20))
    website = db.Column(db.String(200))
    logo_url = db.Column(db.String(500))
    default_zoom = db.Column(db.Integer, default=17)
    is_active = db.Column(db.Boolean, default=True)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    locations = db.relationship('Location', backref='campus', lazy=True)
    # Many-to-many relationship for campus administrators
    administrators = db.relationship('User', secondary='campus_admins', backref=db.backref('managed_campuses', lazy='dynamic'))

class CampusAdmin(db.Model):
    __tablename__ = 'campus_admins'
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), primary_key=True)
    campus_id = db.Column(db.Integer, db.ForeignKey('campuses.id'), primary_key=True)
    assigned_at = db.Column(db.DateTime, default=datetime.utcnow)


class LocationCategory(db.Model):
    __tablename__ = 'location_categories'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), unique=True, nullable=False)
    icon_class = db.Column(db.String(50))
    locations = db.relationship('Location', backref='category', lazy=True)


class Location(db.Model):
    __tablename__ = 'locations'
    id = db.Column(db.Integer, primary_key=True)
    campus_id = db.Column(db.Integer, db.ForeignKey('campuses.id'), nullable=True)
    name = db.Column(db.String(100), nullable=False, index=True)
    description = db.Column(db.Text)
    category_id = db.Column(db.Integer, db.ForeignKey('location_categories.id'), nullable=False)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    address = db.Column(db.String(255))
    opening_hours = db.Column(db.String(255))
    image_url = db.Column(db.String(500))
    verified = db.Column(db.Boolean, default=False)
    verification_source = db.Column(db.String(255))
    published = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    facilities = db.relationship('Facility', backref='location', lazy=True, cascade='all, delete-orphan')


class Facility(db.Model):
    __tablename__ = 'facilities'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    location_id = db.Column(db.Integer, db.ForeignKey('locations.id'), nullable=False)
