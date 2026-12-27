from flask import Blueprint, jsonify, request
import requests
from backend.app import db
from backend.app.models.location import Location, Campus

navigation_bp = Blueprint('navigation', __name__)

OSRM_BASE = 'https://router.project-osrm.org'
OSRM_PROFILE = 'foot'


def _validate_coord(lat, lng):
    try:
        lat = float(lat); lng = float(lng)
    except (TypeError, ValueError):
        return None
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return None
    return lat, lng


@navigation_bp.route('/locations', methods=['GET'])
def nav_locations():
    campus_id = request.args.get('campus_id', type=int)
    q = Location.query.filter_by(published=True)
    if campus_id is not None:
        q = q.filter_by(campus_id=campus_id)
    return jsonify([{
        'id': l.id,
        'name': l.name,
        'category': l.category.name if l.category else 'Other',
        'latitude': l.latitude,
        'longitude': l.longitude,
    } for l in q.all()]), 200


@navigation_bp.route('/route', methods=['GET'])
def nav_route():
    start_lat = request.args.get('start_lat')
    start_lng = request.args.get('start_lng')
    end_lat = request.args.get('end_lat')
    end_lng = request.args.get('end_lng')
    start_id = request.args.get('start_id', type=int)
    end_id = request.args.get('end_id', type=int)

    if start_id:
        s = Location.query.get(start_id)
        if not s:
            return jsonify({'error': 'Start location not found'}), 404
        start_lat, start_lng = s.latitude, s.longitude
    if end_id:
        e = Location.query.get(end_id)
        if not e:
            return jsonify({'error': 'Destination location not found'}), 404
        end_lat, end_lng = e.latitude, e.longitude

    sc = _validate_coord(start_lat, start_lng)
    ec = _validate_coord(end_lat, end_lng)
    if not sc or not ec:
        return jsonify({'error': 'Invalid or missing coordinates'}), 400

    url = f'{OSRM_BASE}/route/v1/{OSRM_PROFILE}/{sc[1]},{sc[0]};{ec[1]},{ec[0]}'
    params = {'overview': 'full', 'geometries': 'geojson', 'steps': 'true', 'alternatives': 'true'}
    try:
        r = requests.get(url, params=params, timeout=20)
        r.raise_for_status()
        data = r.json()
    except requests.RequestException as ex:
        return jsonify({'error': 'Routing provider unavailable', 'detail': str(ex)}), 502

    if data.get('code') != 'Ok' or not data.get('routes'):
        return jsonify({'error': 'No route found between the selected points'}), 404

    routes = []
    for rt in data['routes']:
        legs = rt.get('legs', [])
        steps = []
        for leg in legs:
            for st in leg.get('steps', []):
                maneuver = st.get('maneuver', {})
                steps.append({
                    'instruction': st.get('name') or maneuver.get('type', 'Continue'),
                    'distance': st.get('distance', 0),
                    'duration': st.get('duration', 0),
                    'maneuver': maneuver.get('type'),
                    'modifier': maneuver.get('modifier'),
                    'location': maneuver.get('location'),
                })
        routes.append({
            'distance': rt.get('distance', 0),
            'duration': rt.get('duration', 0),
            'geometry': rt.get('geometry'),
            'steps': steps,
        })

    return jsonify({
        'provider': 'OSRM',
        'profile': OSRM_PROFILE,
        'routes': routes,
    }), 200
PYEOF
echo done