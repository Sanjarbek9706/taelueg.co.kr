import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appUrl } from "@/lib/kakao";
import { createSession } from "@/lib/session";

/** 개발용 로그인. DEV_LOGIN=true 일 때만 동작 (운영 서버에서는 끄세요) */
export async function POST(req: NextRequest) {
  if (process.env.DEV_LOGIN !== "true") return new NextResponse("Not found", { status: 404 });
  const f = await req.formData();
  const userId = String(f.get("userId") || "");
  const name = String(f.get("name") || "").trim();
  let user = userId ? await db.user.findUnique({ where: { id: userId } }) : null;
  if (!user && name) user = await db.user.create({ data: { name, kakaoId: `dev-${Date.now()}` } });
  if (!user) return NextResponse.redirect(`${appUrl()}/login`, 303);
  await createSession(user.id);
  return NextResponse.redirect(`${appUrl()}/machines`, 303);
}
