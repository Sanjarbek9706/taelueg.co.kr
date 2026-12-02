import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appUrl, exchangeCode, fetchProfile } from "@/lib/kakao";
import { normalizePhone } from "@/lib/labels";
import { createSession } from "@/lib/session";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const jar = await cookies();
  const expected = jar.get("drk_oauth_state")?.value;
  jar.delete("drk_oauth_state");
  if (!code || !state || state !== expected) {
    return NextResponse.redirect(`${appUrl()}/login?error=state`);
  }
  try {
    const token = await exchangeCode(code);
    const p = await fetchProfile(token);
    const existing = await db.user.findUnique({ where: { kakaoId: p.id } });
    const user =
      existing ??
      (await db.user.create({
        data: {
          kakaoId: p.id,
          name: p.name || p.nickname || "이름 없음",
          phone: normalizePhone(p.phone) || null,
          avatarUrl: p.avatarUrl,
        },
      }));
    await createSession(user.id);
    const next = !user.position || !user.phone ? "/onboarding" : user.approved ? "/machines" : "/pending";
    return NextResponse.redirect(`${appUrl()}${next}`);
  } catch (e) {
    console.error(e);
    return NextResponse.redirect(`${appUrl()}/login?error=kakao`);
  }
}
