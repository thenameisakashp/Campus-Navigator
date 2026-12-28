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


# ===================== Phase 6.4: Advanced Building/Floor/Room Management =====================

VERIFICATION_STATUSES = ['Pending', 'Verified', 'Rejected']


class Building(db.Model):
    """Represents a building within a campus, with rooftop coordinate mapping."""
    __tablename__ = 'buildings'
    id = db.Column(db.Integer, primary_key=True)
    campus_id = db.Column(db.Integer, db.ForeignKey('campuses.id'), nullable=False, index=True)
    building_name = db.Column(db.String(200), nullable=False, index=True)
    building_code = db.Column(db.String(50), index=True)
    description = db.Column(db.Text)
    building_category = db.Column(db.String(100))  # Academic, Hostel, Admin, Library, etc.
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    rooftop_latitude = db.Column(db.Float)
    rooftop_longitude = db.Column(db.Float)
    address = db.Column(db.String(500))
    number_of_floors = db.Column(db.Integer, default=1)
    image_url = db.Column(db.String(500))
    accessibility_information = db.Column(db.Text)
    opening_hours = db.Column(db.String(255))
    # Location verification workflow
    verification_status = db.Column(db.String(20), default='Pending', nullable=False)
    verified_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    verified_at = db.Column(db.DateTime)
    rejection_reason = db.Column(db.Text)
    last_verification_update = db.Column(db.DateTime)
    is_active = db.Column(db.Boolean, default=True)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    campus = db.relationship('Campus', backref=db.backref('buildings', lazy=True, cascade='all, delete-orphan'))
    floors = db.relationship('Floor', backref='building', lazy=True, cascade='all, delete-orphan')
    facilities = db.relationship('BuildingFacility', backref='building', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'campus_id': self.campus_id,
            'building_name': self.building_name,
            'building_code': self.building_code,
            'description': self.description,
            'building_category': self.building_category,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'rooftop_latitude': self.rooftop_latitude,
            'rooftop_longitude': self.rooftop_longitude,
            'address': self.address,
            'number_of_floors': self.number_of_floors,
            'image_url': self.image_url,
            'accessibility_information': self.accessibility_information,
            'opening_hours': self.opening_hours,
            'verification_status': self.verification_status,
            'verified_by': self.verified_by,
            'verified_at': self.verified_at.isoformat() if self.verified_at else None,
            'rejection_reason': self.rejection_reason,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'created_by': self.created_by,
        }


class Floor(db.Model):
    __tablename__ = 'floors'
    id = db.Column(db.Integer, primary_key=True)
    building_id = db.Column(db.Integer, db.ForeignKey('buildings.id'), nullable=False, index=True)
    floor_number = db.Column(db.Integer, nullable=False)
    floor_name = db.Column(db.String(100))
    floor_description = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    rooms = db.relationship('Room', backref='floor', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'building_id': self.building_id,
            'floor_number': self.floor_number,
            'floor_name': self.floor_name,
            'floor_description': self.floor_description,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }


class Department(db.Model):
    __tablename__ = 'departments'
    id = db.Column(db.Integer, primary_key=True)
    campus_id = db.Column(db.Integer, db.ForeignKey('campuses.id'), nullable=False, index=True)
    department_name = db.Column(db.String(200), nullable=False, index=True)
    department_code = db.Column(db.String(50))
    description = db.Column(db.Text)
    building_id = db.Column(db.Integer, db.ForeignKey('buildings.id'))
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    campus = db.relationship('Campus', backref=db.backref('departments', lazy=True, cascade='all, delete-orphan'))
    building = db.relationship('Building', backref=db.backref('departments', lazy=True))

    def to_dict(self):
        return {
            'id': self.id,
            'campus_id': self.campus_id,
            'department_name': self.department_name,
            'department_code': self.department_code,
            'description': self.description,
            'building_id': self.building_id,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }


class Room(db.Model):
    __tablename__ = 'rooms'
    id = db.Column(db.Integer, primary_key=True)
    floor_id = db.Column(db.Integer, db.ForeignKey('floors.id'), nullable=False, index=True)
    room_number = db.Column(db.String(50), nullable=False, index=True)
    room_name = db.Column(db.String(200))
    room_type = db.Column(db.String(100))  # Classroom, Lab, Office, etc.
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id'))
    description = db.Column(db.Text)
    accessibility_information = db.Column(db.Text)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    department = db.relationship('Department', backref=db.backref('rooms', lazy=True))

    def to_dict(self):
        return {
            'id': self.id,
            'floor_id': self.floor_id,
            'room_number': self.room_number,
            'room_name': self.room_name,
            'room_type': self.room_type,
            'department_id': self.department_id,
            'description': self.description,
            'accessibility_information': self.accessibility_information,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }


class BuildingFacility(db.Model):
    """Facilities associated with a building/campus/floor (Phase 6.4 version)."""
    __tablename__ = 'building_facilities'
    id = db.Column(db.Integer, primary_key=True)
    campus_id = db.Column(db.Integer, db.ForeignKey('campuses.id'), index=True)
    building_id = db.Column(db.Integer, db.ForeignKey('buildings.id'), index=True)
    floor_id = db.Column(db.Integer, db.ForeignKey('floors.id'), index=True)
    facility_name = db.Column(db.String(200), nullable=False, index=True)
    facility_type = db.Column(db.String(100))  # Restroom, Water, Elevator, Cafe, etc.
    description = db.Column(db.Text)
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    operating_hours = db.Column(db.String(255))
    accessibility_information = db.Column(db.Text)
    # Location verification workflow
    verification_status = db.Column(db.String(20), default='Pending', nullable=False)
    verified_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    verified_at = db.Column(db.DateTime)
    rejection_reason = db.Column(db.Text)
    last_verification_update = db.Column(db.DateTime)
    is_active = db.Column(db.Boolean, default=True)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    campus = db.relationship('Campus', backref=db.backref('building_facilities', lazy=True))
    floor = db.relationship('Floor', backref=db.backref('facilities', lazy=True, cascade='all, delete-orphan'))

    def to_dict(self):
        return {
            'id': self.id,
            'campus_id': self.campus_id,
            'building_id': self.building_id,
            'floor_id': self.floor_id,
            'facility_name': self.facility_name,
            'facility_type': self.facility_type,
            'description': self.description,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'operating_hours': self.operating_hours,
            'accessibility_information': self.accessibility_information,
            'verification_status': self.verification_status,
            'verified_by': self.verified_by,
            'verified_at': self.verified_at.isoformat() if self.verified_at else None,
            'rejection_reason': self.rejection_reason,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'created_by': self.created_by,
        }
