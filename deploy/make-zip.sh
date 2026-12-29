#!/usr/bin/env bash
# Creates training-hub.zip (without data) for uploading through Hostinger's file manager / SFTP.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -f training-hub.zip
zip -qr training-hub.zip package.json server.js lib public deploy README.md DEPLOY.md -x '*.DS_Store'
echo "Created $(pwd)/training-hub.zip"
