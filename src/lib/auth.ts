import { redirect } from "next/navigation";
import type { User } from "@prisma/client";
import { db } from "./db";
import { readSession } from "./session";

export async function currentUser(): Promise<User | null> {
  const id = await readSession();
  if (!id) return null;
  return db.user.findUnique({ where: { id } });
}

/** 로그인 + 프로필 입력 + 승인까지 끝난 사용자 */
export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/login");
  if (!u.position || !u.phone) redirect("/onboarding");
  if (!u.approved) redirect("/pending");
  return u;
}

export async function requireOffice(): Promise<User> {
  const u = await requireUser();
  if (u.role !== "OFFICE") throw new Error("사무실 권한이 필요합니다");
  return u;
}

export const POSITIONS = ["수리 기사", "수리 팀장", "사무실", "대표"] as const;

export function roleForPosition(position: string): "TECH" | "OFFICE" {
  return /사무|대표/.test(position) ? "OFFICE" : "TECH";
}
