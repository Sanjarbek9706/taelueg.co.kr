#!/bin/bash
# 새 버전 반영: sudo bash /opt/daeryuk/deploy/update.sh
set -euo pipefail
cd /opt/daeryuk
git pull --ff-only
docker compose -f docker-compose.yml -f docker-compose.caddy.yml up -d --build
docker image prune -f
