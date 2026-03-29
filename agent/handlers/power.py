import subprocess
import platform


def shutdown() -> dict:
    system = platform.system().lower()
    try:
        if system == "windows":
            subprocess.Popen(["shutdown", "/s", "/t", "5"])
        else:
            subprocess.Popen(["sudo", "shutdown", "-h", "+1"])
        return {"success": True, "message": "Apagando sistema..."}
    except Exception as e:
        return {"success": False, "message": str(e)}


def reboot() -> dict:
    system = platform.system().lower()
    try:
        if system == "windows":
            subprocess.Popen(["shutdown", "/r", "/t", "5"])
        else:
            subprocess.Popen(["sudo", "reboot"])
        return {"success": True, "message": "Reiniciando sistema..."}
    except Exception as e:
        return {"success": False, "message": str(e)}
