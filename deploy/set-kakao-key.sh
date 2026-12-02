#!/bin/bash
# 카카오 REST API 키 설정: sudo bash /opt/daeryuk/deploy/set-kakao-key.sh
set -euo pipefail
cd /opt/daeryuk
read -rp "카카오 REST API 키: " KEY
read -rp "Client Secret (없으면 Enter): " SECRET
sed -i "s|^KAKAO_REST_API_KEY=.*|KAKAO_REST_API_KEY=\"$KEY\"|; s|^KAKAO_CLIENT_SECRET=.*|KAKAO_CLIENT_SECRET=\"$SECRET\"|" .env
docker compose -f docker-compose.yml -f docker-compose.caddy.yml up -d app
echo "저장했습니다. 카카오 Redirect URI: $(grep APP_URL .env | cut -d'"' -f2)/api/auth/kakao/callback"
