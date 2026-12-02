#!/bin/bash
# 대륙기계 수리관리 — 서버 자동 설치 스크립트 (Ubuntu 22.04/24.04, Oracle Cloud 등)
# Oracle: 인스턴스 만들기 → 고급 옵션 → 관리(Management) → "초기화 스크립트(cloud-init)" 에 이 파일 내용을 붙여넣기.
# 또는 서버에서: curl -fsSL https://raw.githubusercontent.com/Sanjarbek9706/taelueg.co.kr/main/deploy/cloud-init.sh | sudo bash
set -euxo pipefail
exec > >(tee -a /var/log/daeryuk-install.log) 2>&1

REPO="https://github.com/Sanjarbek9706/taelueg.co.kr.git"
APP_DIR="/opt/daeryuk"

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl git openssl iptables-persistent

# Docker (공식 저장소)
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker

# Oracle Ubuntu 이미지는 기본 방화벽이 80/443 을 막습니다 → 허용
iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT || true
iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT || true
netfilter-persistent save || true

# 소스
if [ ! -d "$APP_DIR/.git" ]; then git clone "$REPO" "$APP_DIR"; else git -C "$APP_DIR" pull --ff-only; fi
cd "$APP_DIR"

# .env (처음 한 번만 생성. 비밀값은 무작위로 만듭니다)
if [ ! -f .env ]; then
  IP=$(curl -fsS https://api.ipify.org || curl -fsS https://ifconfig.me)
  DOMAIN="${IP//./-}.sslip.io"   # 도메인이 생기면 .env 의 DOMAIN/APP_URL 을 바꾸세요
  cat > .env <<ENV
DOMAIN="$DOMAIN"
APP_URL="https://$DOMAIN"
SESSION_SECRET="$(openssl rand -base64 48 | tr -d '\n')"
POSTGRES_PASSWORD="$(openssl rand -hex 24)"
KAKAO_REST_API_KEY=""
KAKAO_CLIENT_SECRET=""
DEV_LOGIN="false"
MAX_PHOTO_MB="20"
ENV
  chmod 600 .env
fi

docker compose -f docker-compose.yml -f docker-compose.caddy.yml up -d --build

# 매일 새벽 3시 DB 백업 (최근 14개 보관)
mkdir -p /opt/daeryuk-backup
cat > /etc/cron.d/daeryuk-backup <<'CRON'
0 3 * * * root cd /opt/daeryuk && docker compose exec -T db pg_dump -U daeryuk daeryuk | gzip > /opt/daeryuk-backup/db-$(date +\%F).sql.gz && ls -1t /opt/daeryuk-backup/*.sql.gz | tail -n +15 | xargs -r rm
CRON

echo "설치 완료: $(grep APP_URL .env)"
