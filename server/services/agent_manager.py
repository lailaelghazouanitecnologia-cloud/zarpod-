import json
import asyncio
from datetime import datetime, timezone
from typing import Optional
from fastapi import WebSocket
from server.database import get_db


class AgentManager:
    def __init__(self):
        self._connections: dict[str, WebSocket] = {}
        self._latest_stats: dict[str, dict] = {}
        self._pending_commands: dict[str, asyncio.Future] = {}

    async def register(self, agent_id: str, websocket: WebSocket, name: str = "", os_info: str = "", ip: str = ""):
        self._connections[agent_id] = websocket
        now = datetime.now(timezone.utc).isoformat()
        db = await get_db()
        try:
            existing = await db.execute("SELECT id FROM agents WHERE id = ?", (agent_id,))
            row = await existing.fetchone()
            if row:
                await db.execute(
                    "UPDATE agents SET status='online', last_seen=?, ip_address=?, name=COALESCE(NULLIF(?, ''), name), os_info=COALESCE(NULLIF(?, ''), os_info) WHERE id=?",
                    (now, ip, name, os_info, agent_id),
                )
            else:
                from server.auth import hash_token
                token_hash = hash_token(agent_id)
                await db.execute(
                    "INSERT INTO agents (id, name, token, ip_address, os_info, status, last_seen) VALUES (?, ?, ?, ?, ?, 'online', ?)",
                    (agent_id, name or agent_id, token_hash, ip, os_info, now),
                )
            await db.commit()
        finally:
            await db.close()

    async def unregister(self, agent_id: str):
        self._connections.pop(agent_id, None)
        self._latest_stats.pop(agent_id, None)
        now = datetime.now(timezone.utc).isoformat()
        db = await get_db()
        try:
            await db.execute("UPDATE agents SET status='offline', last_seen=? WHERE id=?", (now, agent_id))
            await db.commit()
        finally:
            await db.close()

    async def send_to_agent(self, agent_id: str, message: dict) -> bool:
        ws = self._connections.get(agent_id)
        if ws:
            try:
                await ws.send_json(message)
                return True
            except Exception:
                await self.unregister(agent_id)
        return False

    async def send_command(self, agent_id: str, message: dict, timeout: float = 30.0) -> Optional[dict]:
        correlation_id = message.get("id", "")
        future = asyncio.get_event_loop().create_future()
        self._pending_commands[correlation_id] = future
        sent = await self.send_to_agent(agent_id, message)
        if not sent:
            self._pending_commands.pop(correlation_id, None)
            return None
        try:
            result = await asyncio.wait_for(future, timeout=timeout)
            return result
        except asyncio.TimeoutError:
            return {"type": "error", "payload": {"message": "Timeout esperando respuesta del agente"}}
        finally:
            self._pending_commands.pop(correlation_id, None)

    def resolve_command(self, correlation_id: str, result: dict):
        future = self._pending_commands.get(correlation_id)
        if future and not future.done():
            future.set_result(result)

    def update_stats(self, agent_id: str, stats: dict):
        self._latest_stats[agent_id] = stats

    def get_latest_stats(self, agent_id: str) -> Optional[dict]:
        return self._latest_stats.get(agent_id)

    def get_connected_agents(self) -> list[str]:
        return list(self._connections.keys())

    def is_connected(self, agent_id: str) -> bool:
        return agent_id in self._connections


agent_manager = AgentManager()
