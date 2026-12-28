"""Seed initial demonstration data for Campus Navigator Phase 5.

Run from the project root:
    python backend/seed.py

This script is idempotent: running it multiple times won't duplicate rows.
All seed events are clearly marked as demonstration/sample data so they are
never mistaken for real campus events (per the Phase 5 strict rules).
"""
from datetime import datetime, timedelta

from backend.app import create_app, db
from backend.app.models.user import Role, User
from backend.app.models.location import Campus, LocationCategory, Location
from backend.app.models.event import EventCategory, Event


def seed():
    app = create_app()
    ctx = app.app_context()
    ctx.push()

    # ------------------------------------------------------------------
    # Roles
    # ------------------------------------------------------------------
    roles = {}
    for name in ('Admin', 'Faculty', 'Student', 'Super Admin'):
        role = Role.query.filter_by(name=name).first()
        if not role:
            role = Role(name=name, description=f'{name} role')
            db.session.add(role)
            db.session.flush()
        roles[name] = role
    db.session.commit()

    # ------------------------------------------------------------------
    # Users
    # ------------------------------------------------------------------
    def get_or_create_user(username, email, password, full_name, role_name):
        user = User.query.filter_by(username=username).first()
        if not user:
            user = User(
                username=username,
                email=email,
                full_name=full_name,
                role_id=roles[role_name].id,
                is_active=True,
            )
            user.set_password(password)
            db.session.add(user)
            db.session.flush()
        return user

    admin_user = get_or_create_user('admin', 'admin@gech.ac.in', 'AdminPass123!', 'Campus Administrator', 'Admin')
    student_user = get_or_create_user('student1', 'student1@gech.ac.in', 'StudentPass123!', 'First Year Student', 'Student')
    faculty_user = get_or_create_user('faculty1', 'faculty1@gech.ac.in', 'FacultyPass123!', 'Faculty Member', 'Faculty')
    db.session.commit()

    # ------------------------------------------------------------------
    # Campus: Government Engineering College, Hassan (GECH)
    # ------------------------------------------------------------------
    campus = Campus.query.filter_by(short_name='GECH').first()
    if not campus:
        campus = Campus(
            name='Government Engineering College, Hassan',
            short_name='GECH',
            address='Hassan, Karnataka, India',
            latitude=13.01037,
            longitude=76.12081,
            default_zoom=16,
            is_active=True,
        )
        db.session.add(campus)
        db.session.flush()
    db.session.commit()

    # ------------------------------------------------------------------
    # Location Categories
    # ------------------------------------------------------------------
    cat_names = ('Academic Building', 'Library', 'Hostel', 'Sports Ground', 'Cafeteria', 'Auditorium')
    location_categories = {}
    for name in cat_names:
        cat = LocationCategory.query.filter_by(name=name).first()
        if not cat:
            cat = LocationCategory(name=name)
            db.session.add(cat)
            db.session.flush()
        location_categories[name] = cat
    db.session.commit()

    # ------------------------------------------------------------------
    # GECH sample locations
    # ------------------------------------------------------------------
    locations_data = [
        ('Main Building', 'Academic Building', 13.0069, 76.1009, 'Primary academic block with lecture halls.', True),
        ('Central Library', 'Library', 13.0072, 76.1005, 'College central library.', True),
        ('Boys Hostel', 'Hostel', 13.0060, 76.1015, 'Boys hostel block.', True),
        ('Girls Hostel', 'Hostel', 13.0075, 76.0995, 'Girls hostel block.', True),
        ('Sports Ground', 'Sports Ground', 13.0085, 76.0990, 'College sports ground.', True),
        ('Cafeteria', 'Cafeteria', 13.0062, 76.1010, 'Campus cafeteria.', True),
        ('Auditorium', 'Auditorium', 13.0070, 76.1012, 'College auditorium for events.', True),
        ('CSE Block', 'Academic Building', 13.0068, 76.1002, 'Computer Science department block.', True),
    ]
    locations = {}
    for name, cat_name, lat, lon, desc, published in locations_data:
        loc = Location.query.filter_by(name=name, campus_id=campus.id).first()
        if not loc:
            loc = Location(
                campus_id=campus.id,
                name=name,
                description=desc,
                category_id=location_categories[cat_name].id,
                latitude=lat,
                longitude=lon,
                address=f'{name}, GECH Campus, Hassan',
                opening_hours='09:00 - 17:00',
                verified=True,
                published=published,
            )
            db.session.add(loc)
            db.session.flush()
        locations[name] = loc
    db.session.commit()

    # ------------------------------------------------------------------
    # Event Categories
    # ------------------------------------------------------------------
    event_cat_names = ('Tech', 'Cultural', 'Sports', 'Academic', 'Workshop')
    event_categories = {}
    for name in event_cat_names:
        cat = EventCategory.query.filter_by(name=name).first()
        if not cat:
            cat = EventCategory(name=name)
            db.session.add(cat)
            db.session.flush()
        event_categories[name] = cat
    db.session.commit()

    # ------------------------------------------------------------------
    # Sample events (clearly marked as demonstration data)
    # ------------------------------------------------------------------
    now = datetime.utcnow()
    events_data = [
        ('Demo: GECH Tech Symposium 2026',
         'Annual technical symposium featuring student projects and guest talks. [Demo seed data]',
         now + timedelta(days=7),
         now + timedelta(days=7, hours=6),
         'Main Building',
         'Tech',
         'Student Projects & Guest Talks',
         now + timedelta(days=3),
         200,
         True,
         'upcoming'),
        ('Demo: Cultural Evening',
         'An evening of music, dance and drama performances by GECH students. [Demo seed data]',
         now + timedelta(days=14),
         now + timedelta(days=14, hours=4),
         'Auditorium',
         'Cultural',
         'Cultural Club',
         now + timedelta(days=10),
         300,
         True,
         'upcoming'),
        ('Demo: Inter-College Cricket Match',
         'Friendly cricket tournament between GECH and neighboring colleges. [Demo seed data]',
         now + timedelta(days=21),
         now + timedelta(days=21, hours=5),
         'Sports Ground',
         'Sports',
         'Sports Club',
         now + timedelta(days=17),
         None,
         True,
         'upcoming'),
        ('Demo: Web Development Workshop',
         'Hands-on workshop on modern web development fundamentals. [Demo seed data]',
         now + timedelta(days=10),
         now + timedelta(days=10, hours=3),
         'CSE Block',
         'Workshop',
         'CSE Department',
         now + timedelta(days=7),
         50,
         False,  # unpublished draft event
         'upcoming'),
        ('Demo: Alumni Meet 2026',
         'Annual alumni gathering reconnecting GECH graduates. [Demo seed data]',
         now - timedelta(days=30),
         now - timedelta(days=30, hours=3),
         'Auditorium',
         'Academic',
         'Alumni Association',
         now - timedelta(days=60),
         150,
         True,
         'completed'),
    ]
    for (title, desc, start, end, loc_name, cat_name, organizer, deadline,
         capacity, published, status) in events_data:
        event = Event.query.filter_by(title=title).first()
        if not event:
            event = Event(
                title=title,
                description=desc,
                start_time=start,
                end_time=end,
                location_id=locations[loc_name].id,
                category_id=event_categories[cat_name].id,
                organizer=organizer,
                registration_deadline=deadline,
                capacity=capacity,
                is_published=published,
                status=status,
            )
            db.session.add(event)
            db.session.flush()
    db.session.commit()

    print('Seed data created successfully.')
    print(f'Users: admin ({admin_user.id}), student1 ({student_user.id}), faculty1 ({faculty_user.id})')
    print('Events seeded as clearly-marked demonstration data.')


if __name__ == '__main__':
    seed()
