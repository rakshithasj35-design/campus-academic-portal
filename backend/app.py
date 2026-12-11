"""Flask REST API entrypoint for Student Attendance & Internal Marks System."""

from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.middleware.proxy_fix import ProxyFix

from admin_routes import admin_bp
from attendance_routes import attendance_bp
from auth_routes import auth_bp
from config import Config
from course_routes import course_bp
import database as db
from faculty_routes import faculty_bp
from marks_routes import marks_bp
from report_routes import report_bp
from section_routes import section_bp
from student_routes import student_bp


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1, x_prefix=1)

    CORS(
        app,
        origins=Config.FRONTEND_ORIGINS,
        supports_credentials=True,
    )

    app.register_blueprint(auth_bp)
    app.register_blueprint(section_bp)
    app.register_blueprint(student_bp)
    app.register_blueprint(faculty_bp)
    app.register_blueprint(course_bp)
    app.register_blueprint(attendance_bp)
    app.register_blueprint(marks_bp)
    app.register_blueprint(report_bp)
    app.register_blueprint(admin_bp)

    @app.route("/api/health", methods=["GET"])
    def health():
        try:
            row = db.fetch_one("SELECT VERSION() AS mysql_version, DATABASE() AS db_name")
            return jsonify({"status": "ok", "database": row}), 200
        except Exception:
            app.logger.exception("Database health check failed")
            return jsonify({"status": "error", "detail": "Database unavailable"}), 500

    @app.route("/api/public/overview", methods=["GET"])
    def public_overview():
        """Return safe aggregate counts for the public Home page."""
        row = db.fetch_one(
            """
            SELECT
                (SELECT COUNT(*) FROM SECTION) AS sections,
                (SELECT COUNT(*) FROM STUDENT) AS students,
                (SELECT COUNT(*) FROM FACULTY) AS faculty,
                (SELECT COUNT(*) FROM COURSE)  AS courses
            """
        )
        return jsonify({"overview": row}), 200

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Requested API endpoint not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return jsonify({"error": "HTTP method not allowed on this endpoint."}), 405

    @app.errorhandler(500)
    def server_error(_err):
        return jsonify({"error": "Internal server error."}), 500

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=Config.FLASK_PORT, debug=Config.FLASK_DEBUG)
