import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { authorizeUrl } from "@/lib/kakao";

export async function GET() {
  if (!process.env.KAKAO_REST_API_KEY) {
    return NextResponse.json({ error: "KAKAO_REST_API_KEY 가 설정되지 않았습니다" }, { status: 500 });
  }
  const state = crypto.randomUUID();
  (await cookies()).set("drk_oauth_state", state, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600 });
  return NextResponse.redirect(authorizeUrl(state));
}
