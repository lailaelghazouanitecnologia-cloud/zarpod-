from pydantic import BaseModel
from typing import Optional


class AgentInfo(BaseModel):
    id: str
    name: str
    ip_address: str = ""
    os_info: str = ""
    is_self: bool = False
    status: str = "offline"
    last_seen: str = ""


class SystemStats(BaseModel):
    cpu_percent: float = 0
    ram_percent: float = 0
    ram_total_gb: float = 0
    ram_used_gb: float = 0
    disk_percent: float = 0
    disk_total_gb: float = 0
    disk_used_gb: float = 0
    net_sent_mb: float = 0
    net_recv_mb: float = 0


class CommandRequest(BaseModel):
    command_type: str  # "shell", "power", "file_list", "file_read", "file_write", "file_delete"
    payload: dict = {}


class CommandResponse(BaseModel):
    id: int
    agent_id: str
    command_type: str
    payload: str
    result: str
    status: str
    created_at: str
    completed_at: str = ""


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class WSMessage(BaseModel):
    type: str
    id: str = ""
    payload: dict = {}
