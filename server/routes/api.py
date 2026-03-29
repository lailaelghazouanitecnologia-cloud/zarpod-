import json
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from server.auth import get_current_user, verify_login, create_access_token
from server.models import CommandRequest, LoginRequest, TokenResponse
from server.services.agent_manager import agent_manager
from server.database import get_db

router = APIRouter(prefix="/api")


@router.post("/login", response_model=TokenResponse)
async def login(req: LoginRequest):
    if not verify_login(req.username, req.password):
        raise HTTPException(status_code=401, detail="Credenciales invalidas")
    token = create_access_token(req.username)
    return TokenResponse(access_token=token)


@router.get("/agents")
async def list_agents(user: str = Depends(get_current_user)):
    db = await get_db()
    try:
        cursor = await db.execute("SELECT id, name, ip_address, os_info, is_self, status, last_seen FROM agents ORDER BY is_self DESC, name")
        rows = await cursor.fetchall()
        agents = []
        for row in rows:
            agent = dict(row)
            agent["is_online"] = agent_manager.is_connected(agent["id"])
            if agent["is_online"]:
                agent["status"] = "online"
            stats = agent_manager.get_latest_stats(agent["id"])
            agent["latest_stats"] = stats
            agents.append(agent)
        return {"agents": agents}
    finally:
        await db.close()


@router.get("/agents/{agent_id}")
async def get_agent(agent_id: str, user: str = Depends(get_current_user)):
    db = await get_db()
    try:
        cursor = await db.execute("SELECT * FROM agents WHERE id = ?", (agent_id,))
        row = await cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Agente no encontrado")
        agent = dict(row)
        agent["is_online"] = agent_manager.is_connected(agent_id)
        agent["latest_stats"] = agent_manager.get_latest_stats(agent_id)
        return agent
    finally:
        await db.close()


@router.get("/agents/{agent_id}/stats/history")
async def get_stats_history(agent_id: str, limit: int = 60, user: str = Depends(get_current_user)):
    db = await get_db()
    try:
        cursor = await db.execute(
            "SELECT * FROM stats_history WHERE agent_id = ? ORDER BY timestamp DESC LIMIT ?",
            (agent_id, limit),
        )
        rows = await cursor.fetchall()
        return {"stats": [dict(r) for r in reversed(rows)]}
    finally:
        await db.close()


@router.post("/agents/{agent_id}/command")
async def send_command(agent_id: str, req: CommandRequest, user: str = Depends(get_current_user)):
    if not agent_manager.is_connected(agent_id):
        raise HTTPException(status_code=400, detail="Agente no esta conectado")

    correlation_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()

    # Log command
    db = await get_db()
    try:
        await db.execute(
            "INSERT INTO command_log (agent_id, command_type, payload, status, created_at) VALUES (?, ?, ?, 'pending', ?)",
            (agent_id, req.command_type, json.dumps(req.payload), now),
        )
        await db.commit()
    finally:
        await db.close()

    message = {
        "type": req.command_type,
        "id": correlation_id,
        "payload": req.payload,
    }

    timeout = req.payload.get("timeout", 30)
    result = await agent_manager.send_command(agent_id, message, timeout=timeout)

    # Update command log
    db = await get_db()
    try:
        completed = datetime.now(timezone.utc).isoformat()
        status = "success" if result and result.get("type") != "error" else "error"
        await db.execute(
            "UPDATE command_log SET result=?, status=?, completed_at=? WHERE agent_id=? AND created_at=?",
            (json.dumps(result or {}), status, completed, agent_id, now),
        )
        await db.commit()
    finally:
        await db.close()

    if result is None:
        raise HTTPException(status_code=500, detail="No se pudo enviar al agente")

    return {"result": result}


@router.get("/agents/{agent_id}/commands")
async def get_command_history(agent_id: str, limit: int = 50, user: str = Depends(get_current_user)):
    db = await get_db()
    try:
        cursor = await db.execute(
            "SELECT * FROM command_log WHERE agent_id = ? ORDER BY created_at DESC LIMIT ?",
            (agent_id, limit),
        )
        rows = await cursor.fetchall()
        return {"commands": [dict(r) for r in rows]}
    finally:
        await db.close()
