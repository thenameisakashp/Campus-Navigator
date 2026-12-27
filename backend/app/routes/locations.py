from flask import Blueprint, jsonify, request
from backend.app import db
from backend.app.models.location import Location, LocationCategory, Facility, Campus

locations_bp = Blueprint('locations', __name__)


def _location_payload(location):
    category = LocationCategory.query.get(location.category_id)
    facilities = [f.name for f in Facility.query.filter_by(location_id=location.id).all()]
    return {
        'id': location.id,
        'campus_id': location.campus_id,
        'name': location.name,
        'description': location.description,
        'category': category.name if category else 'Other',
        'category_id': location.category_id,
        'latitude': location.latitude,
        'longitude': location.longitude,
        'address': location.address,
        'opening_hours': location.opening_hours,
        'image_url': location.image_url,
        'facilities': facilities,
        'verified': bool(location.verified),
        'verification_source': location.verification_source,
        'published': bool(location.published),
    }


@locations_bp.route('/', methods=['GET'])
def get_locations():
    campus_id = request.args.get('campus_id', type=int)
    q = Location.query
    if campus_id is not None:
        q = q.filter_by(campus_id=campus_id)
    published_only = request.args.get('published', 'true').lower() == 'true'
    if published_only:
        q = q.filter_by(published=True)
    locs = q.all()
    return jsonify([_location_payload(l) for l in locs]), 200


@locations_bp.route('/<int:location_id>', methods=['GET'])
def get_location(location_id):
    loc = Location.query.get_or_404(location_id)
    return jsonify(_location_payload(loc)), 200


@locations_bp.route('/categories', methods=['GET'])
def get_categories():
    cats = LocationCategory.query.all()
    return jsonify([{'id': c.id, 'name': c.name, 'icon_class': c.icon_class} for c in cats]), 200


@locations_bp.route('/campuses', methods=['GET'])
def get_campuses():
    campuses = Campus.query.filter_by(is_active=True).all()
    return jsonify([{
        'id': c.id,
        'name': c.name,
        'short_name': c.short_name,
        'address': c.address,
        'latitude': c.latitude,
        'longitude': c.longitude,
        'default_zoom': c.default_zoom,
    } for c in campuses]), 200
PYEOF
echo done