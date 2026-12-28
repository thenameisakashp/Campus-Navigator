from datetime import datetime
from backend.app import db

class GallerySubmission(db.Model):
    __tablename__ = 'gallery_submissions'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    event_id = db.Column(db.Integer, db.ForeignKey('events.id'))
    image_url = db.Column(db.String(255), nullable=False)
    title = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    category = db.Column(db.String(50)) # Architecture, Nature, Academics, Sports, Events
    status = db.Column(db.String(20), default='pending') # pending, approved, rejected
    rejection_reason = db.Column(db.String(255))
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    likes = db.relationship('GalleryLike', backref='submission', lazy=True, cascade='all, delete-orphan')
    comments = db.relationship('GalleryComment', backref='submission', lazy=True, cascade='all, delete-orphan')

class GalleryLike(db.Model):
    __tablename__ = 'gallery_likes'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    submission_id = db.Column(db.Integer, db.ForeignKey('gallery_submissions.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (db.UniqueConstraint('user_id', 'submission_id', name='_user_submission_like_uc'),)

class GalleryComment(db.Model):
    __tablename__ = 'gallery_comments'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    submission_id = db.Column(db.Integer, db.ForeignKey('gallery_submissions.id'), nullable=False)
    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Favorite(db.Model):
    __tablename__ = 'favorites'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    location_id = db.Column(db.Integer, db.ForeignKey('locations.id'))
    event_id = db.Column(db.Integer, db.ForeignKey('events.id'))
