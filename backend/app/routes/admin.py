from flask import Blueprint, request, jsonify
from backend.app import db
from backend.app.models.location import Location, LocationCategory

admin_bp = Blueprint('admin', __name__)

@admin_bp.route('/locations', methods=['POST'])
# @role_required(['Admin']) - to be implemented after test setup
def add_location():
    data = request.get_json()
    new_loc = Location(
        name=data['name'],
        category_id=data['category_id'],
        latitude=data['latitude'],
        longitude=data['longitude']
    )
    db.session.add(new_loc)
    db.session.commit()
    return jsonify({"msg": "Location added"}), 201
