#!/usr/bin/env bash
set -euo pipefail

SERVICE_FILE="${SERVICE_FILE:-infra/systemd/homepulse-api.service}"
TARGET_SERVICE_PATH="${TARGET_SERVICE_PATH:-/etc/systemd/system/homepulse-api.service}"

sudo cp "$SERVICE_FILE" "$TARGET_SERVICE_PATH"
sudo systemctl daemon-reload
sudo systemctl enable --now homepulse-api
