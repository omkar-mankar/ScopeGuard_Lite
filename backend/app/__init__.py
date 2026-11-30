import logging
from flask import Flask, jsonify
from flask_cors import CORS
from pymongo import MongoClient
from config import Config
from app.extensions import db_manager
from app.routes.analyses import analyses_bp
from app.routes.approvals import approvals_bp
from app.routes.auth import auth_bp
from app.routes.billing import billing_bp
from app.routes.health import health_bp
from app.routes.projects import projects_bp
from app.routes.usage import usage_bp


def create_app(test_config: dict | None = None, mongo_client: MongoClient | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    if test_config:
        app.config.update(test_config)

    logging.basicConfig(
        level=logging.INFO if not app.config["DEBUG"] else logging.DEBUG,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    )

    CORS(
        app,
        origins=app.config["CORS_ORIGINS"],
        supports_credentials=True,
        allow_headers=["Content-Type", "X-CSRF-Token"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    )

    db_manager.init_app(app, client=mongo_client)

    app.register_blueprint(health_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(projects_bp)
    app.register_blueprint(analyses_bp)
    app.register_blueprint(approvals_bp)
    app.register_blueprint(usage_bp)
    app.register_blueprint(billing_bp)

    @app.after_request
    def apply_security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        return response

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Endpoint not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return jsonify({"error": "Method not allowed."}), 405

    @app.errorhandler(500)
    def server_error(_err):
        return jsonify({"error": "An unexpected internal error occurred."}), 500

    return app
