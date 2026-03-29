import json
from datetime import datetime, timezone
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from server.services.agent_manager import agent_manager
from server.database import get_db

router = APIRouter()


@router.websocket("/ws/agent/{agent_id}")
async def agent_websocket(websocket: WebSocket, agent_id: str):
    await websocket.accept()

    try:
        # Wait for register message
        data = await websocket.receive_json()
        if data.get("type") != "register":
            await websocket.close(code=4001, reason="Se esperaba mensaje de registro")
            return

        payload = data.get("payload", {})
        name = payload.get("name", agent_id)
        os_info = payload.get("os_info", "")
        ip = websocket.client.host if websocket.client else ""

        await agent_manager.register(agent_id, websocket, name=name, os_info=os_info, ip=ip)
        await websocket.send_json({"type": "registered", "payload": {"message": "Conectado a Zarpod"}})

        # Main receive loop
        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type", "")
            msg_id = data.get("id", "")
            payload = data.get("payload", {})

            if msg_type == "pong":
                pass  # Heartbeat response

            elif msg_type == "stats":
                agent_manager.update_stats(agent_id, payload)
                # Store in DB
                now = datetime.now(timezone.utc).isoformat()
                db = await get_db()
                try:
                    await db.execute(
                        "INSERT INTO stats_history (agent_id, timestamp, cpu_percent, ram_percent, disk_percent, net_sent_bytes, net_recv_bytes) VALUES (?, ?, ?, ?, ?, ?, ?)",
                        (
                            agent_id, now,
                            payload.get("cpu_percent", 0),
                            payload.get("ram_percent", 0),
                            payload.get("disk_percent", 0),
                            payload.get("net_sent_bytes", 0),
                            payload.get("net_recv_bytes", 0),
                        ),
                    )
                    await db.execute("UPDATE agents SET last_seen=? WHERE id=?", (now, agent_id))
                    await db.commit()
                finally:
                    await db.close()

            elif msg_type in ("command_result", "error", "file_list_result", "file_content"):
                if msg_id:
                    agent_manager.resolve_command(msg_id, data)

    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        await agent_manager.unregister(agent_id)
