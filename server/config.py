import os
import secrets

HOST = os.getenv("ZARPOD_HOST", "0.0.0.0")
PORT = int(os.getenv("ZARPOD_PORT", "8080"))
DATABASE_PATH = os.getenv("ZARPOD_DB", "data/zarpod.db")
SECRET_KEY = os.getenv("ZARPOD_SECRET", secrets.token_hex(32))
ADMIN_USER = os.getenv("ZARPOD_ADMIN_USER", "admin")
ADMIN_PASS = os.getenv("ZARPOD_ADMIN_PASS", "zarpod2024")
SELF_AGENT_ENABLED = os.getenv("ZARPOD_SELF_AGENT", "true").lower() == "true"
STATS_INTERVAL = int(os.getenv("ZARPOD_STATS_INTERVAL", "5"))
