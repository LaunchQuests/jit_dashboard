#!/usr/bin/env bash
# Just In Time Training Hub – server setup for a Hostinger VPS (Ubuntu 22.04 / 24.04).
# Safe to run again: it installs what is missing, keeps your data and restarts the app.
# Run as root:  bash /opt/training-hub/deploy/setup-server.sh
set -euo pipefail

APP_DIR=/opt/training-hub
DATA_DIR=/var/lib/training-hub
ENV_FILE=/etc/training-hub.env
SERVICE=training-hub
CREDS=/root/training-hub-credentials.txt

[ "$(id -u)" = 0 ] || { echo "Please run as root (sudo -i)"; exit 1; }
[ -f "$APP_DIR/server.js" ] || { echo "App not found in $APP_DIR – upload it first (see DEPLOY.md)"; exit 1; }
export DEBIAN_FRONTEND=noninteractive

echo "==> Installing system packages"
apt-get update -qq
apt-get install -y -qq curl ca-certificates gnupg ufw rsync debian-keyring debian-archive-keyring apt-transport-https >/dev/null

if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 18 ]; then
  echo "==> Installing Node.js 22"
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi
echo "    node $(node -v)"

if ! command -v caddy >/dev/null; then
  echo "==> Installing Caddy (web server with automatic HTTPS)"
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -qq && apt-get install -y -qq caddy >/dev/null
fi

echo "==> App user and folders"
id -u hub >/dev/null 2>&1 || useradd --system --home "$APP_DIR" --shell /usr/sbin/nologin hub
mkdir -p "$DATA_DIR"
chown -R hub:hub "$DATA_DIR"
chown -R root:root "$APP_DIR"

if [ ! -f "$ENV_FILE" ]; then
  echo "==> Creating $ENV_FILE with new random passwords"
  # (|| true: tr ends with SIGPIPE once head has enough, which pipefail would treat as an error)
  gen() { (LC_ALL=C tr -dc "$2" </dev/urandom 2>/dev/null || true) | head -c "$1"; }
  ADMIN_PW=$(gen 12 'A-HJ-NP-Za-km-z2-9'); MGMT_PW=$(gen 12 'A-HJ-NP-Za-km-z2-9'); STORE_PW=$(gen 8 'A-HJ-NP-Za-km-z2-9'); STORE_PIN=$(gen 4 '0-9')
  cat > "$ENV_FILE" <<ENV
NODE_ENV=production
PORT=3000
DATA_DIR=$DATA_DIR
# Used only when the database is created for the first time:
ADMIN_PASSWORD=$ADMIN_PW
MANAGEMENT_PASSWORD=$MGMT_PW
STORE_PASSWORD=$STORE_PW
STORE_PIN=$STORE_PIN
ENV
  chmod 600 "$ENV_FILE"
  cat > "$CREDS" <<TXT
Just In Time Training Hub – first logins (created $(date))
Admin       : admin / $ADMIN_PW
Management  : management / $MGMT_PW   (and regional / $MGMT_PW)
Every store : $STORE_PW   manager PIN: $STORE_PIN
Change these from the Admin Dashboard after the first login.
TXT
  chmod 600 "$CREDS"
fi

echo "==> systemd service"
cat > /etc/systemd/system/$SERVICE.service <<UNIT
[Unit]
Description=Just In Time Training Hub
After=network.target

[Service]
Type=simple
User=hub
WorkingDirectory=$APP_DIR
EnvironmentFile=$ENV_FILE
ExecStart=/usr/bin/node $APP_DIR/server.js
Restart=always
RestartSec=3
NoNewPrivileges=true
ProtectSystem=full
ReadWritePaths=$DATA_DIR

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable $SERVICE >/dev/null 2>&1
systemctl restart $SERVICE

echo "==> Web server (Caddy)"
IP=$(curl -4 -fsS --max-time 8 https://api.ipify.org || hostname -I | awk '{print $1}')
HOST="$(echo "$IP" | tr . -).sslip.io"
DOMAIN_LINE=""
[ -n "${DOMAIN:-}" ] && DOMAIN_LINE="$DOMAIN {
	encode gzip
	reverse_proxy 127.0.0.1:3000
}
"
cat > /etc/caddy/Caddyfile <<CADDY
# Plain IP address (http)
:80 {
	encode gzip
	reverse_proxy 127.0.0.1:3000
}

# Same server with free automatic HTTPS – needed to install the app (PWA) on phones
$HOST {
	encode gzip
	reverse_proxy 127.0.0.1:3000
}
$DOMAIN_LINE
CADDY
systemctl enable caddy >/dev/null 2>&1
systemctl restart caddy

echo "==> Firewall"
ufw allow OpenSSH >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null
ufw --force enable >/dev/null

sleep 2
if curl -fsS http://127.0.0.1:3000/api/health >/dev/null; then echo "==> App is running"; else echo "!! App did not start – run: journalctl -u $SERVICE -n 50"; exit 1; fi

cat <<DONE

============================================================
 Just In Time Training Hub is live
   Store App   : http://$IP/          https://$HOST/
   Management  : http://$IP/management   https://$HOST/management
   Admin       : http://$IP/admin        https://$HOST/admin
 Use the https:// links on phones to install the app.
 (HTTPS certificate can take ~1 minute on first start.)

 Logins: cat $CREDS
============================================================
DONE
[ -f "$CREDS" ] && cat "$CREDS"
