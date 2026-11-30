from flask import Blueprint, jsonify

api_bp = Blueprint("api", __name__)


@api_bp.route("/health", methods=["GET"])
def health_check():
    """Return service health status."""
    return jsonify({"app": "SprintiLife", "status": "ok"}), 200
