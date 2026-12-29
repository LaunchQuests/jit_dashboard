#!/usr/bin/env bash
# Upload the app from this computer to the VPS and (re)start it.
# Usage:  ./deploy/deploy.sh root@YOUR_VPS_IP
set -euo pipefail
TARGET="${1:?Usage: ./deploy/deploy.sh root@YOUR_VPS_IP}"
cd "$(dirname "$0")/.."
echo "==> Uploading app to $TARGET:/opt/training-hub"
ssh "$TARGET" 'mkdir -p /opt/training-hub && (command -v rsync >/dev/null || (apt-get update -qq && apt-get install -y -qq rsync >/dev/null))'
rsync -az --chmod=go+rX --delete --exclude data --exclude node_modules --exclude .git --exclude '*.log' --exclude training-hub.zip ./ "$TARGET:/opt/training-hub/"
echo "==> Running server setup"
ssh "$TARGET" "DOMAIN='${DOMAIN:-}' bash /opt/training-hub/deploy/setup-server.sh"
