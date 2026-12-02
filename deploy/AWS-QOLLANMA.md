# 대륙기계 수리관리 — xodija.com turgan AWS serveriga o'rnatish

Maqsad: dasturni **xodija.com ishlab turgan o'sha AWS serverga**, uni buzmasdan qo'shish.

- Dastur Docker ichida ishlaydi: o'z PostgreSQL bazasi va `127.0.0.1:3001` porti bilan.
- Tashqaridan kirishni mavjud **Nginx** yangi domen orqali uzatadi. xodija.com sozlamalariga tegilmaydi.
- Papka: `/opt/daeryuk`.

> **GPT/ChatGPT uchun eslatma:** bu serverda allaqachon ishlab turgan xodija.com sayti bor. Uning Nginx konfiguratsiyasi, konteynerlari, bazasi va portlarini **o'zgartirma, o'chirma va qayta ishga tushirma**. Faqat yangi fayllar qo'sh. `nginx -t` muvaffaqiyatli bo'lmaguncha Nginx'ni reload qilma.

---

## 0. Boshlashdan oldin

**Domen tanlang.** Misol uchun `repair.xodija.com`. Keyinchalik `repair.taelueg.co.kr` ga o'tkazish mumkin.

**DNS:** domen boshqaruvida (Route 53, Gabia, Cafe24 va hokazo) **A record** qo'shing:
- Nom: `repair`
- Qiymat: serverning ommaviy IP manzili (xodija.com qaysi IP'ga qaragan bo'lsa, o'sha)

**AWS Security Group:** 80 va 443 portlar ochiq bo'lishi kerak. xodija.com ishlayotgan bo'lsa, ular allaqachon ochiq. 3001 portni **ochmang**.

## 1. Serverga ulaning va holatni tekshiring

```bash
ssh ubuntu@SERVER_IP          # xodija.com uchun qanday ulansangiz, shunday

uname -m                      # x86_64 yoki aarch64
free -h                       # RAM
df -h /                       # bo'sh joy (kamida 10 GB bo'sh bo'lsin)
sudo ss -tlnp | grep -E ':(80|443|3000|3001|5432)\b'   # band portlar
docker --version; docker compose version
nginx -v
```

- 3001 port band bo'lsa, quyida `APP_PORT` ni boshqa raqamga (masalan 3002) o'zgartiring va Nginx faylida ham shu raqamni yozing.
- 80/443 portni Nginx emas, boshqa dastur (Caddy, Apache yoki Docker konteyner) ishlatayotgan bo'lsa, GPT'ga ayting. 5-qadamni o'sha dasturga moslash kerak bo'ladi.

## 2. Docker (yo'q bo'lsa) va swap (RAM 2 GB dan kam bo'lsa)

```bash
# Docker yo'q bo'lsa
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER && newgrp docker

# RAM kam bo'lsa: build vaqtida xotira yetmay qolmasligi uchun 2 GB swap
if [ $(free -m | awk '/Mem:/{print $2}') -lt 2000 ] && ! swapon --show | grep -q .; then
  sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
fi
```

## 3. Kodni yuklab olish va `.env` yaratish

```bash
sudo git clone https://github.com/Sanjarbek9706/taelueg.co.kr.git /opt/daeryuk
sudo chown -R $USER:$USER /opt/daeryuk
cd /opt/daeryuk

DOMAIN="repair.xodija.com"     # ← o'zingizning domeningiz
cat > .env <<ENV
APP_URL="https://$DOMAIN"
APP_PORT="3001"
SESSION_SECRET="$(openssl rand -base64 48 | tr -d '\n')"
POSTGRES_PASSWORD="$(openssl rand -hex 24)"
KAKAO_REST_API_KEY=""
KAKAO_CLIENT_SECRET=""
DEV_LOGIN="false"
MAX_PHOTO_MB="20"
ENV
chmod 600 .env
```

`.env` faylini hech kimga yubormang va GitHub'ga yuklamang.

## 4. Dasturni ishga tushirish

```bash
cd /opt/daeryuk
docker compose -f docker-compose.yml -f docker-compose.nginx.yml up -d --build
docker compose -f docker-compose.yml -f docker-compose.nginx.yml ps     # app va db "running"
curl -I http://127.0.0.1:3001/login                                     # HTTP/1.1 200 chiqishi kerak
```

Birinchi build 5–10 daqiqa davom etadi. Xato bo'lsa, logni ko'ring:
`docker compose -f docker-compose.yml -f docker-compose.nginx.yml logs app --tail 100`

## 5. Nginx: yangi domenni ulash (xodija.com'ga tegmasdan)

```bash
DOMAIN="repair.xodija.com"     # ← 3-qadamdagi bilan bir xil
sudo cp /opt/daeryuk/deploy/nginx-daeryuk.conf /etc/nginx/sites-available/daeryuk
sudo sed -i "s/DOMAIN/$DOMAIN/" /etc/nginx/sites-available/daeryuk
sudo ln -s /etc/nginx/sites-available/daeryuk /etc/nginx/sites-enabled/daeryuk
sudo nginx -t && sudo systemctl reload nginx
```

`nginx -t` xato bersa, reload **qilmang**. Avval xatoni tuzating.
Agar serverda `sites-available` papkasi bo'lmasa (Amazon Linux), faylni `/etc/nginx/conf.d/daeryuk.conf` ga qo'ying.

## 6. HTTPS (bepul sertifikat)

```bash
sudo apt-get install -y certbot python3-certbot-nginx     # Amazon Linux: sudo dnf install -y certbot python3-certbot-nginx
sudo certbot --nginx -d repair.xodija.com
```

Brauzerda `https://repair.xodija.com` ochilib, login sahifasi chiqishi kerak.

## 7. Kakao login'ni ulash

1. [developers.kakao.com](https://developers.kakao.com) → **대륙기계** ilovasi:
   - **앱 키 → REST API 키** ni nusxalang.
   - **카카오 로그인 → 활성화 설정: ON**.
   - **Redirect URI:** `https://repair.xodija.com/api/auth/kakao/callback`
   - **플랫폼 → Web → 사이트 도메인:** `https://repair.xodija.com`
   - **동의항목:** 닉네임, 프로필 사진.
2. Serverda kalitni kiriting:
   ```bash
   cd /opt/daeryuk
   nano .env      # KAKAO_REST_API_KEY="..." qatoriga kalitni yozing
   docker compose -f docker-compose.yml -f docker-compose.nginx.yml up -d app
   ```
3. Saytga kirib, Kakao bilan **birinchi bo'lib siz** ro'yxatdan o'ting. Birinchi foydalanuvchi avtomatik ofis (admin) bo'ladi, qolganlarni siz tasdiqlaysiz.

## 8. Zaxira nusxa (har kuni)

```bash
sudo mkdir -p /opt/daeryuk-backup
echo '0 3 * * * root cd /opt/daeryuk && docker compose exec -T db pg_dump -U daeryuk daeryuk | gzip > /opt/daeryuk-backup/db-$(date +\%F).sql.gz && ls -1t /opt/daeryuk-backup/*.sql.gz | tail -n +15 | xargs -r rm' | sudo tee /etc/cron.d/daeryuk-backup
```

Rasmlar ham bazada, shuning uchun bu nusxa hammasini o'z ichiga oladi.

## Yangilash (keyingi versiyalar)

```bash
cd /opt/daeryuk && git pull && docker compose -f docker-compose.yml -f docker-compose.nginx.yml up -d --build && docker image prune -f
```

## Muammo bo'lsa

| Belgisi | Sabab va yechim |
|---|---|
| Build paytida `Killed` yoki `exit 137` | Xotira yetmadi. 2-qadamdagi swap'ni qo'shing. |
| 502 Bad Gateway | App ishlamayapti. `docker compose ... logs app` ni ko'ring. Port raqami Nginx bilan bir xilmi, tekshiring. |
| Rasm yuklashda 413 | Nginx'da `client_max_body_size 100M;` yo'q. 5-qadamdagi faylni tekshiring. |
| Kakao "redirect_uri mismatch" | Kakao'dagi Redirect URI `.env` dagi `APP_URL` + `/api/auth/kakao/callback` bilan harfma-harf bir xil bo'lishi kerak. |
