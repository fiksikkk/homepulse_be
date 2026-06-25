#!/usr/bin/env bash
set -euo pipefail

cd /opt/homepulse/current

pnpm install --frozen-lockfile
pnpm build
sudo systemctl restart homepulse-api
sudo systemctl is-active homepulse-api
