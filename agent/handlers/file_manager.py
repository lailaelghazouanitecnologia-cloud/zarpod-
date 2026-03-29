import os
import stat
from datetime import datetime


def list_directory(path: str) -> dict:
    try:
        path = os.path.abspath(path)
        if not os.path.isdir(path):
            return {"success": False, "message": f"No es un directorio: {path}"}

        items = []
        for entry in sorted(os.listdir(path)):
            full_path = os.path.join(path, entry)
            try:
                st = os.stat(full_path)
                items.append({
                    "name": entry,
                    "path": full_path,
                    "is_dir": os.path.isdir(full_path),
                    "size": st.st_size,
                    "modified": datetime.fromtimestamp(st.st_mtime).isoformat(),
                    "permissions": stat.filemode(st.st_mode),
                })
            except OSError:
                items.append({"name": entry, "path": full_path, "is_dir": False, "size": 0, "modified": "", "permissions": ""})

        return {"success": True, "path": path, "items": items}
    except PermissionError:
        return {"success": False, "message": f"Sin permiso para acceder: {path}"}
    except Exception as e:
        return {"success": False, "message": str(e)}


def read_file(path: str, max_size: int = 1024 * 1024) -> dict:
    try:
        path = os.path.abspath(path)
        size = os.path.getsize(path)
        if size > max_size:
            return {"success": False, "message": f"Archivo demasiado grande: {size} bytes (max {max_size})"}
        with open(path, "r", encoding="utf-8", errors="replace") as f:
            content = f.read()
        return {"success": True, "path": path, "content": content, "size": size}
    except Exception as e:
        return {"success": False, "message": str(e)}


def write_file(path: str, content: str) -> dict:
    try:
        path = os.path.abspath(path)
        with open(path, "w", encoding="utf-8") as f:
            f.write(content)
        return {"success": True, "path": path, "message": "Archivo escrito correctamente"}
    except Exception as e:
        return {"success": False, "message": str(e)}


def delete_file(path: str) -> dict:
    try:
        path = os.path.abspath(path)
        if os.path.isdir(path):
            return {"success": False, "message": "No se puede eliminar un directorio con este comando"}
        os.remove(path)
        return {"success": True, "path": path, "message": "Archivo eliminado"}
    except Exception as e:
        return {"success": False, "message": str(e)}
