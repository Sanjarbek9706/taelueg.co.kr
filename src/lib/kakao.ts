import { db } from "./db";

const AUTH = "https://kauth.kakao.com";
const API = "https://kapi.kakao.com";

export function appUrl() {
  return (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function redirectUri() {
  return `${appUrl()}/api/auth/kakao/callback`;
}

export function authorizeUrl(state: string) {
  const u = new URL(`${AUTH}/oauth/authorize`);
  u.searchParams.set("client_id", process.env.KAKAO_REST_API_KEY || "");
  u.searchParams.set("redirect_uri", redirectUri());
  u.searchParams.set("response_type", "code");
  u.searchParams.set("state", state);
  return u.toString();
}

export async function exchangeCode(code: string): Promise<string> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: process.env.KAKAO_REST_API_KEY || "",
    redirect_uri: redirectUri(),
    code,
  });
  if (process.env.KAKAO_CLIENT_SECRET) body.set("client_secret", process.env.KAKAO_CLIENT_SECRET);
  const r = await fetch(`${AUTH}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body,
  });
  if (!r.ok) throw new Error(`카카오 토큰 발급 실패 (${r.status})`);
  const j = (await r.json()) as { access_token: string };
  return j.access_token;
}

export type KakaoProfile = { id: string; nickname: string; name?: string; phone?: string; avatarUrl?: string };

export async function fetchProfile(accessToken: string): Promise<KakaoProfile> {
  const r = await fetch(`${API}/v2/user/me`, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!r.ok) throw new Error(`카카오 사용자 정보 조회 실패 (${r.status})`);
  const j = (await r.json()) as {
    id: number;
    kakao_account?: {
      name?: string;
      phone_number?: string;
      profile?: { nickname?: string; profile_image_url?: string };
    };
  };
  const a = j.kakao_account ?? {};
  return {
    id: String(j.id),
    nickname: a.profile?.nickname || "",
    name: a.name,
    phone: a.phone_number, // 비즈 앱 + 동의항목 심사 후에만 제공됨
    avatarUrl: a.profile?.profile_image_url,
  };
}

/**
 * 알림 보내기. 지금은 앱 안 알림(Notice)으로 저장합니다.
 * TODO: 카카오 비즈니스 인증 후 알림톡 API 를 여기에 연결 (sentKakao=true 로 기록).
 */
export async function sendNotice(userIds: string[], message: string, link?: string) {
  const ids = [...new Set(userIds)];
  if (!ids.length) return;
  await db.notice.createMany({ data: ids.map((userId) => ({ userId, message, link })) });
}
