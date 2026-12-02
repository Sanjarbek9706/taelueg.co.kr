import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me || !me.approved) return new NextResponse("로그인이 필요합니다", { status: 401 });
  const { id } = await params;
  const p = await db.photo.findUnique({ where: { id }, select: { thumb: true } });
  if (!p) return new NextResponse("없음", { status: 404 });
  return new NextResponse(Buffer.from(p.thumb), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
