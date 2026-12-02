# 대륙기계 수리관리

(주)대륙기계 중고 장비(목재파쇄기 등) 수리 과정을 기록하는 모바일 웹 앱입니다.
Mobile web app for tracking repairs of used machines at TAELUEG MACHINERY Co., Ltd.

**흐름:** 장비 입고 → 기사 점검 · 수리 항목 작성 → 사무실로 승인 요청 → 사무실이 고객 승인 후 "수리 시작" → 수리 전/중/후 사진 → 부품 교체완료 체크 → 수리 완료

## 기능

- **카카오 로그인**: 처음 로그인하면 이름(카카오 닉네임)·전화번호·직책을 입력합니다. 사무실이 승인해야 사용할 수 있습니다. 가장 처음 가입한 사람은 자동으로 사무실(관리자)이 됩니다.
- **장비 목록**: 상태별 필터(입고·점검·승인대기·수리중·완료), 검색, 내 장비만 보기
- **입고 등록 / 수정**: 모델, 번호, 출처, 입고일, 센터/고객 장비, 고객 이름·전화, 메모
- **장비 상세**: 진행 단계, 담당 기사(여러 명), 수리 항목(추가·수정·삭제, 교체완료 체크와 교체한 사람), 진행 기록
- **사진**: 수리 전/중/후 탭, 카메라 촬영 또는 앨범에서 여러 장, 사진마다 올린 사람·시간 표시, 사람별 필터, 원본 보기·다운로드. 원본과 썸네일을 PostgreSQL 에 저장합니다.
- **승인함 (사무실)**: 승인 대기 장비를 확인하고 "수리 시작"
- **사용자 관리 (사무실)**: 가입 승인, 기사/사무실 권한 변경
- **알림**: 승인 요청, 수리 시작, 수리 완료, 가입 승인 알림을 앱의 "내 정보"에서 확인. 카카오 알림톡은 카카오 비즈니스 인증 후 `src/lib/kakao.ts` 의 `sendNotice()` 에 연결합니다.

## 기술

Next.js 15 (App Router, TypeScript) · PostgreSQL 16 · Prisma 6 · sharp (썸네일) · Docker

```
prisma/schema.prisma        데이터베이스 구조 (User, Machine, MachineTechnician, RepairItem, Photo, StatusHistory, Notice)
src/app/(app)/              로그인 후 화면 (장비 목록, 상세, 입고, 승인함, 내 정보, 사용자 관리)
src/app/api/auth/           카카오 로그인 / 개발용 로그인 / 로그아웃
src/app/api/photos/         사진 업로드, 원본, 썸네일, 삭제
src/app/actions.ts          서버 동작 (상태 변경, 수리 항목, 기사 배정 등)
src/lib/                    DB, 세션, 카카오, 표시용 라벨
```

## 내 컴퓨터에서 실행 (개발)

필요: Node.js 22, PostgreSQL 16 (또는 Docker)

```bash
npm install
cp .env.example .env          # DATABASE_URL, SESSION_SECRET 채우기. 카카오 없이 테스트하려면 DEV_LOGIN="true"
docker compose up -d db       # PostgreSQL 만 Docker 로 실행 (이미 설치돼 있으면 생략)
npx prisma migrate deploy     # 테이블 생성
npm run db:seed               # (선택) 예시 데이터
npm run dev                   # http://localhost:3000
```

## 서버에 배포 (자동 스크립트)

Oracle Cloud 등 Ubuntu 서버에서 한 번에 설치합니다 (Docker, 방화벽, HTTPS, 매일 DB 백업):

```bash
curl -fsSL https://raw.githubusercontent.com/Sanjarbek9706/taelueg.co.kr/main/deploy/cloud-init.sh | sudo bash
```

- 도메인이 없으면 `서버IP.sslip.io` 주소로 HTTPS 가 자동 설정됩니다 (예: `https://152-70-1-2.sslip.io`).
- 카카오 키 넣기: `sudo bash /opt/daeryuk/deploy/set-kakao-key.sh`
- 새 버전 반영: `sudo bash /opt/daeryuk/deploy/update.sh`
- Oracle 콘솔의 VCN 보안 목록(Security List)에서 80, 443 포트 인바운드를 열어야 합니다.

## 서버에 배포 (직접)

1. 서버(우분투 등)에 Docker 설치
2. `git clone` 후 `cp .env.example .env`, 값 채우기:
   - `APP_URL` = 실제 주소 (예: `https://repair.taelueg.co.kr`)
   - `SESSION_SECRET` = `openssl rand -base64 48`
   - `POSTGRES_PASSWORD` = 강한 비밀번호
   - `KAKAO_REST_API_KEY` (+ 필요하면 `KAKAO_CLIENT_SECRET`)
   - `DEV_LOGIN="false"`
3. `docker compose up -d --build` → 3000 포트. 앞에 HTTPS 프록시(Caddy, Nginx)를 둡니다.
4. DB 백업: `docker compose exec db pg_dump -U daeryuk daeryuk > backup.sql` (사진도 DB 안에 있으므로 이것만 백업하면 됩니다)

## 카카오 설정 (developers.kakao.com → 앱 "대륙기계")

1. **앱 키 → REST API 키**를 `KAKAO_REST_API_KEY` 에
2. **카카오 로그인 → 활성화 ON**, **Redirect URI**: `{APP_URL}/api/auth/kakao/callback`
3. **플랫폼 → Web 사이트 도메인**: `{APP_URL}`
4. **동의항목**: 닉네임·프로필 사진 (바로 사용 가능). 전화번호·이름은 비즈 앱 전환과 심사 후 사용 가능하며, 그 전에는 사용자가 직접 입력합니다.

## 보안

- 이 저장소는 공개(public)입니다. 키와 비밀번호는 절대 코드에 넣지 말고 서버의 `.env` 에만 두세요 (`.env` 는 git 에 올라가지 않습니다).
- 운영 서버에서는 `DEV_LOGIN="false"` 로 두세요.
