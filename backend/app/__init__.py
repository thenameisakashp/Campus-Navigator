from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from backend.config import Config

db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    CORS(app)

    from backend.app.routes.auth import auth_bp
    from backend.app.routes.locations import locations_bp
    from backend.app.routes.events import events_bp
    from backend.app.routes.admin import admin_bp
    from backend.app.routes.navigation import navigation_bp
    from backend.app.routes.users import users_bp
    from backend.app.routes.campuses import campuses_bp
    from backend.app.routes.buildings import buildings_bp
    from backend.app.routes.dashboard import dashboard_bp
    from backend.app.routes.analytics import analytics_bp
    from backend.app.routes.audit import audit_bp
    from backend.app.routes.gallery import gallery_bp
    from backend.app.routes.notifications import notifications_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(users_bp, url_prefix='/api/users')
    app.register_blueprint(campuses_bp, url_prefix='/api/campuses')
    app.register_blueprint(buildings_bp, url_prefix='/api/v1')
    app.register_blueprint(dashboard_bp, url_prefix='/api')
    app.register_blueprint(analytics_bp, url_prefix='/api')
    app.register_blueprint(audit_bp, url_prefix='/api')
    app.register_blueprint(locations_bp, url_prefix='/api/locations')
    app.register_blueprint(events_bp, url_prefix='/api/events')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(gallery_bp, url_prefix='/api/gallery')
    app.register_blueprint(notifications_bp, url_prefix='/api/notifications')

    @app.route('/')
    def root():
        return {'application': 'Campus Navigator', 'status': 'running'}, 200

    @app.route('/api/health')
    def health():
        return {'status': 'healthy'}, 200

    return app