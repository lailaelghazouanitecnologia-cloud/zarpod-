import aiosqlite
import os
from server.config import DATABASE_PATH

SCHEMA = """
CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    token TEXT NOT NULL,
    ip_address TEXT DEFAULT '',
    os_info TEXT DEFAULT '',
    is_self INTEGER DEFAULT 0,
    last_seen TEXT DEFAULT '',
    status TEXT DEFAULT 'offline'
);

CREATE TABLE IF NOT EXISTS stats_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_id TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    cpu_percent REAL DEFAULT 0,
    ram_percent REAL DEFAULT 0,
    disk_percent REAL DEFAULT 0,
    net_sent_bytes INTEGER DEFAULT 0,
    net_recv_bytes INTEGER DEFAULT 0,
    FOREIGN KEY (agent_id) REFERENCES agents(id)
);

CREATE TABLE IF NOT EXISTS command_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_id TEXT NOT NULL,
    command_type TEXT NOT NULL,
    payload TEXT DEFAULT '',
    result TEXT DEFAULT '',
    status TEXT DEFAULT 'pending',
    created_at TEXT NOT NULL,
    completed_at TEXT DEFAULT '',
    FOREIGN KEY (agent_id) REFERENCES agents(id)
);
"""


async def get_db() -> aiosqlite.Connection:
    os.makedirs(os.path.dirname(DATABASE_PATH) or ".", exist_ok=True)
    db = await aiosqlite.connect(DATABASE_PATH)
    db.row_factory = aiosqlite.Row
    return db


async def init_db():
    db = await get_db()
    try:
        await db.executescript(SCHEMA)
        await db.commit()
    finally:
        await db.close()
