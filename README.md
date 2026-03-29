# Zarpod - Raspberry Pi Control Center

Sistema de control remoto que corre en una Raspberry Pi para gestionar otros ordenadores (y a si misma) desde una app movil React Native.

## Arquitectura

```
[App Movil React Native] <--REST/WebSocket--> [Raspberry Pi Server] <--WebSocket--> [Agentes en PCs]
```

### Componentes

- **server/** - Backend FastAPI que corre en la Raspberry Pi
- **agent/** - Agente ligero que corre en cada PC controlado
- **mobile/** - App React Native para controlar todo desde el movil

## Instalacion

### Servidor (Raspberry Pi)

```bash
cd server
pip install -r requirements.txt
python main.py
```

### Agente (en cada PC a controlar)

```bash
cd agent
pip install -r requirements.txt
python main.py --server ws://<IP_RASPBERRY>:8080/ws/agent --name "Mi PC"
```

### App Movil

```bash
cd mobile
npm install
npx expo start
```

## Funcionalidades

- Monitoreo en tiempo real (CPU, RAM, Disco, Red)
- Ejecucion remota de comandos
- Control de energia (apagar, reiniciar)
- Gestion de archivos
- Control de la propia Raspberry Pi
- Notificaciones de estado de agentes
