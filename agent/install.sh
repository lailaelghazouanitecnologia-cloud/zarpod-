#!/bin/bash
# Zarpod Agent - Script de instalacion como servicio systemd
# Uso: sudo bash install.sh <SERVER_URL> [AGENT_NAME] [AGENT_ID]

set -e

SERVER_URL="${1:?Uso: $0 <SERVER_URL> [AGENT_NAME] [AGENT_ID]}"
AGENT_NAME="${2:-$(hostname)}"
AGENT_ID="${3:-$(hostname | tr '[:upper:]' '[:lower:]' | tr ' ' '-')}"

INSTALL_DIR="/opt/zarpod-agent"
VENV_DIR="$INSTALL_DIR/venv"
USER="zarpod"

echo "=== Instalando Zarpod Agent ==="
echo "Servidor: $SERVER_URL"
echo "Nombre: $AGENT_NAME"
echo "ID: $AGENT_ID"

# Create user if not exists
if ! id "$USER" &>/dev/null; then
    useradd -r -s /bin/false $USER
    echo "Usuario $USER creado"
fi

# Install files
mkdir -p $INSTALL_DIR
cp -r . $INSTALL_DIR/
chown -R $USER:$USER $INSTALL_DIR

# Create virtual environment
python3 -m venv $VENV_DIR
$VENV_DIR/bin/pip install -r $INSTALL_DIR/requirements.txt

# Configure sudoers for power commands
cat > /etc/sudoers.d/zarpod-agent <<SUDOERS
$USER ALL=(ALL) NOPASSWD: /sbin/shutdown, /sbin/reboot, /usr/sbin/shutdown, /usr/sbin/reboot
SUDOERS
chmod 440 /etc/sudoers.d/zarpod-agent

# Create systemd service
cat > /etc/systemd/system/zarpod-agent.service <<SERVICE
[Unit]
Description=Zarpod Agent
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=$USER
WorkingDirectory=$INSTALL_DIR
ExecStart=$VENV_DIR/bin/python -m agent.main --server $SERVER_URL --name "$AGENT_NAME" --id $AGENT_ID
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
SERVICE

# Enable and start
systemctl daemon-reload
systemctl enable zarpod-agent
systemctl start zarpod-agent

echo "=== Zarpod Agent instalado y ejecutandose ==="
echo "Ver logs: journalctl -u zarpod-agent -f"
