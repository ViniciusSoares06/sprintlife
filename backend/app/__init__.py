import os

from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.exc import IntegrityError

db = SQLAlchemy()


def normalize_database_uri(uri):
    """Normalize postgres:// and bare postgresql:// URIs to use psycopg2."""
    if not uri:
        return uri
    if uri.startswith("postgres://"):
        uri = uri.replace("postgres://", "postgresql://", 1)
    if uri.startswith("postgresql://"):
        uri = uri.replace("postgresql://", "postgresql+psycopg2://", 1)
    return uri


def create_app(test_config=None):
    """Create and configure the Flask application instance."""
    app = Flask(__name__)

    if test_config is None:
        env_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".env"))
        load_dotenv(env_path)
        database_url = os.getenv("DATABASE_URL")
        if database_url:
            app.config["SQLALCHEMY_DATABASE_URI"] = database_url
    else:
        app.config.update(test_config)

    effective_uri = normalize_database_uri(app.config.get("SQLALCHEMY_DATABASE_URI"))
    if effective_uri:
        app.config["SQLALCHEMY_DATABASE_URI"] = effective_uri

    app.config.setdefault("SQLALCHEMY_TRACK_MODIFICATIONS", False)

    if effective_uri and (
        effective_uri.startswith("postgresql://")
        or effective_uri.startswith("postgresql+")
    ):
        app.config.setdefault(
            "SQLALCHEMY_ENGINE_OPTIONS",
            {"pool_pre_ping": True, "connect_args": {"connect_timeout": 10}},
        )

    frontend_url = (os.getenv("FRONTEND_URL") or "").strip().rstrip("/")
    cors_origins = frontend_url if frontend_url else "*"
    CORS(
        app,
        origins=cors_origins,
        allow_headers=["Content-Type", "Authorization"],
    )
    db.init_app(app)

    from app.models import (  # noqa: F401
        Expense,
        Project,
        Risk,
        Task,
        UserSettings,
        WeeklyWorkout,
    )
    from app.routes import api_bp

    app.register_blueprint(api_bp, url_prefix="/api")

    with app.app_context():
        db.create_all()
        if db.session.execute(db.select(UserSettings)).scalars().first() is None:
            default_settings = UserSettings(
                id=1,
                monthly_budget_limit=150.0,
                next_experience="Pedal em Morretes",
            )
            db.session.add(default_settings)
            try:
                db.session.commit()
            except IntegrityError:
                db.session.rollback()

    return app
