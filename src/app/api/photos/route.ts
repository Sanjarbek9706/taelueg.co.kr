import { NextResponse, type NextRequest } from "next/server";
import sharp from "sharp";
import type { PhotoStage } from "@prisma/client";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";

const STAGES: PhotoStage[] = ["BEFORE", "DURING", "AFTER"];

/** 사진 업로드: machineId, stage, memo, files[] (여러 장) */
export async function POST(req: NextRequest) {
  const me = await currentUser();
  if (!me || !me.approved) return NextResponse.json({ error: "로그인이 필요합니다" }, { status: 401 });

  const f = await req.formData();
  const machineId = String(f.get("machineId") || "");
  const stage = String(f.get("stage") || "") as PhotoStage;
  const memo = String(f.get("memo") || "").trim() || null;
  if (!STAGES.includes(stage)) return NextResponse.json({ error: "잘못된 단계" }, { status: 400 });
  const machine = await db.machine.findUnique({ where: { id: machineId }, select: { id: true } });
  if (!machine) return NextResponse.json({ error: "장비를 찾을 수 없습니다" }, { status: 404 });

  const maxBytes = Number(process.env.MAX_PHOTO_MB || 20) * 1024 * 1024;
  const files = f.getAll("files").filter((x): x is File => x instanceof File && x.size > 0);
  if (!files.length) return NextResponse.json({ error: "사진이 없습니다" }, { status: 400 });

  const ids: string[] = [];
  for (const file of files) {
    if (!file.type.startsWith("image/")) return NextResponse.json({ error: `${file.name}: 이미지 파일이 아닙니다` }, { status: 400 });
    if (file.size > maxBytes) return NextResponse.json({ error: `${file.name}: 파일이 너무 큽니다` }, { status: 413 });
    let buf: Buffer = Buffer.from(await file.arrayBuffer());
    let mimeType = file.type;
    let width: number | undefined, height: number | undefined, thumb: Buffer;
    try {
      // PHOTO_MAX_PX > 0 이면 원본을 그 크기(긴 변)로 줄여 JPEG 로 저장 → DB 용량 절약. 0 이면 원본 그대로.
      const maxPx = Number(process.env.PHOTO_MAX_PX ?? 2560);
      if (maxPx > 0) {
        const out = await sharp(buf, { failOn: "none" })
          .rotate()
          .resize(maxPx, maxPx, { fit: "inside", withoutEnlargement: true })
          .jpeg({ quality: 82, mozjpeg: true })
          .toBuffer({ resolveWithObject: true });
        if (out.data.length < buf.length) {
          buf = out.data;
          mimeType = "image/jpeg";
        }
      }
      const img = sharp(buf, { failOn: "none" }).rotate();
      const meta = await img.metadata();
      const swap = (meta.orientation ?? 1) >= 5;
      width = swap ? meta.height : meta.width;
      height = swap ? meta.width : meta.height;
      thumb = await img.resize(480, 480, { fit: "inside", withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
    } catch {
      return NextResponse.json({ error: `${file.name}: 이미지를 읽을 수 없습니다` }, { status: 400 });
    }
    const p = await db.photo.create({
      data: {
        machineId,
        stage,
        memo,
        uploadedById: me.id,
        mimeType,
        fileName: file.name || null,
        sizeBytes: buf.length,
        width,
        height,
        data: new Uint8Array(buf),
        thumb: new Uint8Array(thumb),
      },
      select: { id: true },
    });
    ids.push(p.id);
  }
  // 사진을 올린 기사는 자동으로 담당 기사에 추가
  if (me.role === "TECH") {
    await db.machineTechnician.upsert({
      where: { machineId_userId: { machineId, userId: me.id } },
      create: { machineId, userId: me.id },
      update: {},
    });
  }
  return NextResponse.json({ ids });
}
