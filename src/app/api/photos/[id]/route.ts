import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";

/** 원본 보기 / ?download=1 이면 다운로드 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me || !me.approved) return new NextResponse("로그인이 필요합니다", { status: 401 });
  const { id } = await params;
  const p = await db.photo.findUnique({
    where: { id },
    select: { data: true, mimeType: true, fileName: true, stage: true, machine: { select: { model: true, number: true } } },
  });
  if (!p) return new NextResponse("없음", { status: 404 });
  const ext = p.mimeType.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
  const name = `${p.machine.model}-${p.machine.number}-${p.stage.toLowerCase()}-${id.slice(-6)}.${ext}`;
  const headers: Record<string, string> = {
    "Content-Type": p.mimeType,
    "Cache-Control": "private, max-age=31536000, immutable",
  };
  if (req.nextUrl.searchParams.get("download")) headers["Content-Disposition"] = `attachment; filename="${name}"`;
  return new NextResponse(Buffer.from(p.data), { headers });
}

/** 삭제: 올린 사람 또는 사무실 */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me || !me.approved) return NextResponse.json({ error: "로그인이 필요합니다" }, { status: 401 });
  const { id } = await params;
  const p = await db.photo.findUnique({ where: { id }, select: { uploadedById: true } });
  if (!p) return NextResponse.json({ error: "없음" }, { status: 404 });
  if (p.uploadedById !== me.id && me.role !== "OFFICE") return NextResponse.json({ error: "권한이 없습니다" }, { status: 403 });
  await db.photo.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
