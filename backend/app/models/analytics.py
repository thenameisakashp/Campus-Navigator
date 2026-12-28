from datetime import datetime
from backend.app import db


EVENT_TYPES = [
    'Building Search',
    'Destination Search',
    'Navigation Started',
    'Route Requested',
    'Destination Selected',
]


class NavigationEvent(db.Model):
    __tablename__ = 'navigation_events'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True, index=True)
    campus_id = db.Column(db.Integer, db.ForeignKey('campuses.id'), nullable=True, index=True)
    building_id = db.Column(db.Integer, db.ForeignKey('buildings.id'), nullable=True, index=True)
    event_type = db.Column(db.String(50), nullable=False, index=True)
    source = db.Column(db.String(255))
    destination = db.Column(db.String(255))
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'campus_id': self.campus_id,
            'building_id': self.building_id,
            'event_type': self.event_type,
            'source': self.source,
            'destination': self.destination,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }
