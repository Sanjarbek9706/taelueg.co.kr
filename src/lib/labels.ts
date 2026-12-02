import type { MachineStatus, PhotoStage } from "@prisma/client";

export const STATUS_ORDER: MachineStatus[] = ["RECEIVED", "INSPECTING", "AWAITING_APPROVAL", "REPAIRING", "DONE"];

export const STATUS_LABEL: Record<MachineStatus, string> = {
  RECEIVED: "입고",
  INSPECTING: "점검",
  AWAITING_APPROVAL: "승인대기",
  REPAIRING: "수리중",
  DONE: "완료",
};

export const STAGE_ORDER: PhotoStage[] = ["BEFORE", "DURING", "AFTER"];

export const STAGE_LABEL: Record<PhotoStage, string> = {
  BEFORE: "수리 전",
  DURING: "수리 중",
  AFTER: "수리 후",
};

export const MODELS = ["140P", "200P", "18TRC", "21TRC-HS", "23TRC", "210E", "15CR"];
export const ORIGINS = ["영천본소", "세종", "광주", "구미", "순창", "고령"];

const COLORS = ["#d71a20", "#2563c9", "#178a4c", "#b7791f", "#7c3aed", "#0e7490", "#be185d", "#4d7c0f"];

/** 사용자 id 로 항상 같은 색 */
export function userColor(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

export function fmtDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fmtShort(d: Date) {
  const k = new Date(d.toLocaleString("en-US", { timeZone: "Asia/Seoul" }));
  return `${k.getMonth() + 1}/${k.getDate()} ${String(k.getHours()).padStart(2, "0")}:${String(k.getMinutes()).padStart(2, "0")}`;
}

/** "+82 10-1234-5678" → "010-1234-5678" */
export function normalizePhone(p?: string | null) {
  if (!p) return "";
  const d = p.replace(/^\+82\s*/, "0").replace(/[^0-9]/g, "");
  if (d.length === 11) return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return p;
}
