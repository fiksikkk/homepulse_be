#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/homepulse/current}"

mkdir -p "$APP_DIR"
pnpm install
pnpm build

echo "Build complete. Copy dist/, config/ and infra/systemd/homepulse-api.service to target host."
