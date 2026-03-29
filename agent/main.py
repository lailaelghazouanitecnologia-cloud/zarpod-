import asyncio
import json
import platform
import uuid
import argparse
import websockets
from agent.handlers.system_stats import get_system_stats
from agent.handlers.command_exec import execute_command
from agent.handlers.power import shutdown, reboot
from agent.handlers.file_manager import list_directory, read_file, write_file, delete_file

STATS_INTERVAL = 5
RECONNECT_BASE = 5
RECONNECT_MAX = 60


async def run_agent(server_url: str, agent_id: str = None, name: str = None, is_self: bool = False):
    agent_id = agent_id or str(uuid.uuid4())
    name = name or platform.node()
    os_info = f"{platform.system()} {platform.release()} ({platform.machine()})"
    backoff = RECONNECT_BASE

    while True:
        try:
            async with websockets.connect(server_url) as ws:
                print(f"[Zarpod Agent] Conectado a {server_url}")
                backoff = RECONNECT_BASE

                # Send registration
                await ws.send(json.dumps({
                    "type": "register",
                    "payload": {
                        "name": name,
                        "os_info": os_info,
                        "is_self": is_self,
                    }
                }))

                reg_response = await ws.recv()
                print(f"[Zarpod Agent] {json.loads(reg_response).get('payload', {}).get('message', 'Registrado')}")

                # Start stats sender in background
                stats_task = asyncio.create_task(_send_stats_loop(ws))

                try:
                    async for message in ws:
                        data = json.loads(message)
                        await _handle_message(ws, data)
                finally:
                    stats_task.cancel()

        except (websockets.ConnectionClosed, ConnectionRefusedError, OSError) as e:
            print(f"[Zarpod Agent] Desconectado: {e}. Reintentando en {backoff}s...")
        except Exception as e:
            print(f"[Zarpod Agent] Error: {e}. Reintentando en {backoff}s...")

        await asyncio.sleep(backoff)
        backoff = min(backoff * 2, RECONNECT_MAX)


async def _send_stats_loop(ws):
    while True:
        try:
            stats = get_system_stats()
            await ws.send(json.dumps({"type": "stats", "payload": stats}))
        except Exception:
            break
        await asyncio.sleep(STATS_INTERVAL)


async def _handle_message(ws, data: dict):
    msg_type = data.get("type", "")
    msg_id = data.get("id", "")
    payload = data.get("payload", {})

    response = None

    if msg_type == "ping":
        response = {"type": "pong", "id": msg_id, "payload": {}}

    elif msg_type == "shell":
        cmd = payload.get("cmd", "")
        timeout = payload.get("timeout", 30)
        result = await execute_command(cmd, timeout=timeout)
        response = {"type": "command_result", "id": msg_id, "payload": result}

    elif msg_type == "power":
        action = payload.get("action", "")
        if action == "shutdown":
            result = shutdown()
        elif action == "reboot":
            result = reboot()
        else:
            result = {"success": False, "message": f"Accion desconocida: {action}"}
        response = {"type": "command_result", "id": msg_id, "payload": result}

    elif msg_type == "file_list":
        path = payload.get("path", "/")
        result = list_directory(path)
        response = {"type": "file_list_result", "id": msg_id, "payload": result}

    elif msg_type == "file_read":
        path = payload.get("path", "")
        result = read_file(path)
        response = {"type": "file_content", "id": msg_id, "payload": result}

    elif msg_type == "file_write":
        path = payload.get("path", "")
        content = payload.get("content", "")
        result = write_file(path, content)
        response = {"type": "command_result", "id": msg_id, "payload": result}

    elif msg_type == "file_delete":
        path = payload.get("path", "")
        result = delete_file(path)
        response = {"type": "command_result", "id": msg_id, "payload": result}

    elif msg_type == "get_stats":
        stats = get_system_stats()
        response = {"type": "stats", "id": msg_id, "payload": stats}

    if response:
        await ws.send(json.dumps(response))


def main():
    parser = argparse.ArgumentParser(description="Zarpod Agent")
    parser.add_argument("--server", required=True, help="URL del servidor WebSocket (ej: ws://192.168.1.100:8080/ws/agent/mi-pc)")
    parser.add_argument("--name", default=None, help="Nombre del equipo")
    parser.add_argument("--id", default=None, help="ID unico del agente")
    args = parser.parse_args()

    agent_id = args.id or str(uuid.uuid4())
    server_url = args.server
    if not server_url.endswith(agent_id):
        server_url = f"{server_url.rstrip('/')}/{agent_id}" if "/ws/agent" in server_url else f"{server_url.rstrip('/')}/ws/agent/{agent_id}"

    asyncio.run(run_agent(server_url=server_url, agent_id=agent_id, name=args.name))


if __name__ == "__main__":
    main()
