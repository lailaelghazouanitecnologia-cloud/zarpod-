import asyncio
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from server.config import HOST, PORT, SELF_AGENT_ENABLED
from server.database import init_db
from server.routes.api import router as api_router
from server.routes.ws import router as ws_router

app = FastAPI(title="Zarpod", version="1.0.0", description="Raspberry Pi Control Center")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)
app.include_router(ws_router)


@app.on_event("startup")
async def startup():
    await init_db()
    if SELF_AGENT_ENABLED:
        asyncio.create_task(_start_self_agent())


async def _start_self_agent():
    """Start a local agent to monitor the Raspberry Pi itself."""
    await asyncio.sleep(2)  # Wait for server to be ready
    try:
        from agent.main import run_agent
        asyncio.create_task(run_agent(
            server_url=f"ws://127.0.0.1:{PORT}/ws/agent/raspberry-pi-self",
            agent_id="raspberry-pi-self",
            name="Raspberry Pi (local)",
            is_self=True,
        ))
    except Exception as e:
        print(f"[Zarpod] Error iniciando agente local: {e}")


@app.get("/health")
async def health():
    return {"status": "ok", "service": "zarpod"}


if __name__ == "__main__":
    uvicorn.run("server.main:app", host=HOST, port=PORT, reload=False)
