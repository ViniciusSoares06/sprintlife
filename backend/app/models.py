from datetime import datetime, timezone

from app import db


def utcnow():
    """Return the current timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


class UserSettings(db.Model):
    """Global user preferences and monthly budget settings."""

    __tablename__ = "user_settings"

    id = db.Column(db.Integer, primary_key=True)
    monthly_budget_limit = db.Column(db.Float, nullable=False, default=150.0)
    next_experience = db.Column(
        db.String(255), nullable=False, default="Pedal em Morretes"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "monthly_budget_limit": self.monthly_budget_limit,
            "next_experience": self.next_experience,
        }


class Project(db.Model):
    """Project entity with charter details, tasks, and risks."""

    __tablename__ = "projects"

    VALID_STATUSES = ("HIBERNATION", "ACTIVE", "COMPLETED")

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    area = db.Column(db.String(100), nullable=False)
    status = db.Column(db.String(20), nullable=False, default="HIBERNATION")
    charter_goal = db.Column(db.Text, nullable=True)
    charter_deadline = db.Column(db.String(50), nullable=True)
    charter_dod = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    tasks = db.relationship(
        "Task",
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="Task.position",
    )
    risks = db.relationship(
        "Risk",
        back_populates="project",
        cascade="all, delete-orphan",
    )

    def to_dict(self, include_relations=True):
        data = {
            "id": self.id,
            "title": self.title,
            "area": self.area,
            "status": self.status,
            "charter_goal": self.charter_goal,
            "charter_deadline": self.charter_deadline,
            "charter_dod": self.charter_dod,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_relations:
            data["tasks"] = [t.to_dict() for t in self.tasks]
            data["risks"] = [r.to_dict() for r in self.risks]
        return data


class Task(db.Model):
    """Actionable task belonging to a project."""

    __tablename__ = "tasks"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(
        db.Integer, db.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    title = db.Column(db.String(255), nullable=False)
    estimated_hours = db.Column(db.Float, nullable=False, default=1.0)
    is_done = db.Column(db.Boolean, nullable=False, default=False)
    in_weekly_sprint = db.Column(db.Boolean, nullable=False, default=False)
    position = db.Column(db.Integer, nullable=False, default=0)

    project = db.relationship("Project", back_populates="tasks")

    def to_dict(self):
        return {
            "id": self.id,
            "project_id": self.project_id,
            "title": self.title,
            "estimated_hours": self.estimated_hours,
            "is_done": self.is_done,
            "in_weekly_sprint": self.in_weekly_sprint,
            "position": self.position,
        }


class Risk(db.Model):
    """Identified project risk and its mitigation plan."""

    __tablename__ = "risks"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(
        db.Integer, db.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    description = db.Column(db.String(500), nullable=False)
    mitigation_plan = db.Column(db.String(500), nullable=False)

    project = db.relationship("Project", back_populates="risks")

    def to_dict(self):
        return {
            "id": self.id,
            "project_id": self.project_id,
            "description": self.description,
            "mitigation_plan": self.mitigation_plan,
        }


class WeeklyWorkout(db.Model):
    """Weekly workout tracking record."""

    __tablename__ = "weekly_workouts"

    id = db.Column(db.Integer, primary_key=True)
    week_start = db.Column(db.String(10), unique=True, nullable=False)
    gym_sessions = db.Column(db.Integer, nullable=False, default=0)
    athletics_done = db.Column(db.Boolean, nullable=False, default=False)

    def to_dict(self):
        return {
            "id": self.id,
            "week_start": self.week_start,
            "gym_sessions": self.gym_sessions,
            "athletics_done": self.athletics_done,
        }


class Expense(db.Model):
    """Monthly expense entry."""

    __tablename__ = "expenses"

    id = db.Column(db.Integer, primary_key=True)
    month_ref = db.Column(db.String(7), nullable=False)
    description = db.Column(db.String(255), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "month_ref": self.month_ref,
            "description": self.description,
            "amount": self.amount,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
