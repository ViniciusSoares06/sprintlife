import os

from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.exc import IntegrityError

db = SQLAlchemy()


def create_app(test_config=None):
    """Create and configure the Flask application instance."""
    env_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".env"))
    load_dotenv(env_path)

    app = Flask(__name__)

    database_url = os.getenv("DATABASE_URL")
    if database_url:
        if database_url.startswith("postgres://"):
            database_url = database_url.replace("postgres://", "postgresql://", 1)
        if database_url.startswith("postgresql://"):
            database_url = database_url.replace("postgresql://", "postgresql+psycopg2://", 1)

        app.config["SQLALCHEMY_DATABASE_URI"] = database_url
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    engine_options = {"pool_pre_ping": True}
    if database_url and database_url.startswith("postgresql"):
        engine_options["connect_args"] = {"connect_timeout": 10}
    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = engine_options

    if test_config:
        app.config.update(test_config)

    CORS(app)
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
