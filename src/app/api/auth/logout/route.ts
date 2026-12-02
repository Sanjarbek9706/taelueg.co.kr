import { NextResponse } from "next/server";
import { appUrl } from "@/lib/kakao";
import { clearSession } from "@/lib/session";

export async function POST() {
  await clearSession();
  return NextResponse.redirect(`${appUrl()}/login`, 303);
}
