import logging
from typing import Any
from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.database import Database
from pymongo.errors import PyMongoError

logger = logging.getLogger(__name__)


class DatabaseManager:
    """Manages MongoDB client connection, indexes, and graceful error handling."""

    def __init__(self) -> None:
        self.client: MongoClient | None = None
        self.db: Database | None = None
        self.last_error: str | None = None

    def init_app(self, app: Any, client: MongoClient | None = None) -> None:
        self.last_error = None
        if client is not None:
            self.client = client
            db_name = app.config.get("MONGODB_DB_NAME", "scopeguard_lite")
            self.db = self.client[db_name]
            self.ensure_indexes()
            return

        uri = app.config.get("MONGODB_URI", "")
        db_name = app.config.get("MONGODB_DB_NAME", "scopeguard_lite")
        if not uri:
            self.last_error = "MONGODB_URI is not configured."
            logger.warning("MONGODB_URI is not configured; database endpoints will return 503.")
            self.client = None
            self.db = None
            return

        try:
            self.client = MongoClient(
                uri,
                serverSelectionTimeoutMS=5000,
                connectTimeoutMS=5000,
                socketTimeoutMS=10000,
            )
            # Ping to verify connection without leaking URI
            self.client.admin.command("ping")
            self.db = self.client[db_name]
            self.ensure_indexes()
            logger.info("Connected to MongoDB database '%s'.", db_name)
        except PyMongoError as exc:
            self.last_error = f"Database connection failed: {type(exc).__name__}"
            logger.error("MongoDB connection error (%s).", type(exc).__name__)
            self.client = None
            self.db = None

    def ensure_indexes(self) -> None:
        if self.db is None:
            return
        try:
            self.db.users.create_index([("email", ASCENDING)], unique=True)
            self.db.projects.create_index([("owner_id", ASCENDING), ("updated_at", DESCENDING)])
            self.db.analyses.create_index([("owner_id", ASCENDING), ("created_at", DESCENDING)])
            self.db.analyses.create_index([("project_id", ASCENDING), ("created_at", DESCENDING)])
            self.db.approvals.create_index([("token_hash", ASCENDING)], unique=True)
            self.db.approvals.create_index([("owner_id", ASCENDING), ("created_at", DESCENDING)])
            self.db.approvals.create_index([("analysis_id", ASCENDING)])
            self.db.activity_logs.create_index([("owner_id", ASCENDING), ("created_at", DESCENDING)])
            self.db.password_resets.create_index([("token_hash", ASCENDING)], unique=True)
            self.db.password_resets.create_index([("expires_at", ASCENDING)])
        except PyMongoError as exc:
            logger.error("Failed to create MongoDB indexes (%s).", type(exc).__name__)

    def is_connected(self) -> bool:
        if self.client is None or self.db is None:
            return False
        try:
            self.client.admin.command("ping")
            return True
        except PyMongoError:
            return False


db_manager = DatabaseManager()
