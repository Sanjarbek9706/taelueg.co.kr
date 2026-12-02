"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { MachineStatus, Ownership } from "@prisma/client";
import { db } from "@/lib/db";
import { currentUser, requireOffice, requireUser, roleForPosition } from "@/lib/auth";
import { sendNotice } from "@/lib/kakao";
import { STATUS_ORDER } from "@/lib/labels";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function machinePath(id: string) {
  return `/machines/${id}`;
}

async function officeIds() {
  const rows = await db.user.findMany({ where: { role: "OFFICE", approved: true }, select: { id: true } });
  return rows.map((r) => r.id);
}

async function techIds(machineId: string) {
  const rows = await db.machineTechnician.findMany({ where: { machineId }, select: { userId: true } });
  return rows.map((r) => r.userId);
}

async function setStatus(machineId: string, to: MachineStatus, userId: string) {
  const m = await db.machine.findUniqueOrThrow({ where: { id: machineId } });
  if (m.status === to) return m;
  await db.$transaction([
    db.machine.update({ where: { id: machineId }, data: { status: to } }),
    db.statusHistory.create({ data: { machineId, from: m.status, to, changedById: userId } }),
  ]);
  return m;
}

/* ───────── 프로필 ───────── */

export async function saveProfile(formData: FormData) {
  const me = await currentUser();
  if (!me) redirect("/login");
  const name = str(formData, "name");
  const phone = str(formData, "phone");
  let position = str(formData, "position");
  if (position === "기타") position = str(formData, "positionOther") || "기타";
  if (!name || !phone || !position) throw new Error("이름, 전화번호, 직책을 모두 입력해 주세요");

  const first = !me.position;
  // 처음 가입한 사람이 아무도 없으면 첫 사용자를 사무실(관리자)로 자동 승인
  const anyApproved = await db.user.count({ where: { approved: true } });
  const bootstrap = first && anyApproved === 0;

  await db.user.update({
    where: { id: me.id },
    data: {
      name,
      phone,
      position,
      ...(first ? { role: bootstrap ? "OFFICE" : roleForPosition(position) } : {}),
      ...(bootstrap ? { approved: true } : {}),
    },
  });

  if (first && !bootstrap) {
    await sendNotice(await officeIds(), `${name}님(${position})이 가입했습니다. 승인해 주세요.`, "/users");
    redirect("/pending");
  }
  revalidatePath("/", "layout");
  redirect(first ? "/machines" : "/me?saved=1");
}

/* ───────── 사용자 관리 (사무실) ───────── */

export async function setUserAccess(formData: FormData) {
  await requireOffice();
  const id = str(formData, "userId");
  const approved = str(formData, "approved") === "true";
  const role = str(formData, "role") === "OFFICE" ? "OFFICE" : "TECH";
  const u = await db.user.update({ where: { id }, data: { approved, role } });
  if (approved) await sendNotice([u.id], "가입이 승인되었습니다. 이제 사용할 수 있습니다.", "/machines");
  revalidatePath("/users");
}

/* ───────── 장비 ───────── */

export async function createMachine(formData: FormData) {
  const me = await requireUser();
  const model = str(formData, "model");
  const number = str(formData, "number");
  const origin = str(formData, "origin") === "기타" ? str(formData, "originOther") : str(formData, "origin");
  const ownership = (str(formData, "ownership") === "CUSTOMER" ? "CUSTOMER" : "CENTER") as Ownership;
  const arrivedAt = str(formData, "arrivedAt");
  if (!model || !number || !origin || !arrivedAt) throw new Error("모델, 번호, 출처, 입고일은 필수입니다");

  const m = await db.machine.create({
    data: {
      model,
      number,
      origin,
      ownership,
      ownerName: ownership === "CUSTOMER" ? str(formData, "ownerName") || null : null,
      ownerPhone: ownership === "CUSTOMER" ? str(formData, "ownerPhone") || null : null,
      arrivedAt: new Date(arrivedAt + "T00:00:00Z"),
      note: str(formData, "note") || null,
      createdById: me.id,
      technicians: me.role === "TECH" ? { create: { userId: me.id } } : undefined,
      history: { create: { to: "RECEIVED", changedById: me.id } },
    },
  });
  redirect(`${machinePath(m.id)}?new=1`);
}

export async function updateMachine(formData: FormData) {
  await requireUser();
  const id = str(formData, "machineId");
  const ownership = (str(formData, "ownership") === "CUSTOMER" ? "CUSTOMER" : "CENTER") as Ownership;
  await db.machine.update({
    where: { id },
    data: {
      model: str(formData, "model"),
      number: str(formData, "number"),
      origin: str(formData, "origin"),
      ownership,
      ownerName: ownership === "CUSTOMER" ? str(formData, "ownerName") || null : null,
      ownerPhone: ownership === "CUSTOMER" ? str(formData, "ownerPhone") || null : null,
      arrivedAt: new Date(str(formData, "arrivedAt") + "T00:00:00Z"),
      note: str(formData, "note") || null,
    },
  });
  revalidatePath(machinePath(id));
  redirect(machinePath(id));
}

export async function deleteMachine(formData: FormData) {
  await requireOffice();
  const id = str(formData, "machineId");
  if (str(formData, "confirm") !== "삭제") throw new Error("확인 문구가 맞지 않습니다");
  await db.machine.delete({ where: { id } });
  redirect("/machines");
}

/** 다음 단계로 (입고→점검→승인대기, 수리중→완료) */
export async function advance(formData: FormData) {
  const me = await requireUser();
  const id = str(formData, "machineId");
  const m = await db.machine.findUniqueOrThrow({ where: { id }, include: { items: true } });
  const label = `${m.model} #${m.number}`;

  if (m.status === "RECEIVED") {
    await setStatus(id, "INSPECTING", me.id);
  } else if (m.status === "INSPECTING") {
    if (!m.items.length) throw new Error("수리 항목을 먼저 입력해 주세요");
    await setStatus(id, "AWAITING_APPROVAL", me.id);
    await sendNotice(await officeIds(), `[대륙기계] ${label} 점검 완료. 수리 항목 ${m.items.length}개 승인 요청.`, machinePath(id));
  } else if (m.status === "REPAIRING") {
    const left = m.items.filter((i) => !i.replaced).length;
    if (left) throw new Error(`교체하지 않은 항목이 ${left}개 남았습니다`);
    await setStatus(id, "DONE", me.id);
    await sendNotice(await officeIds(), `[대륙기계] ${label} 수리 완료. 수리 후 사진을 확인하세요.`, machinePath(id));
  } else if (m.status === "AWAITING_APPROVAL") {
    throw new Error("사무실 승인이 필요합니다");
  }
  revalidatePath(machinePath(id));
  revalidatePath("/machines");
}

/** 사무실: 고객 승인 완료 → 수리 시작 */
export async function approveRepair(formData: FormData) {
  const me = await requireOffice();
  const id = str(formData, "machineId");
  const m = await db.machine.findUniqueOrThrow({ where: { id } });
  if (m.status !== "AWAITING_APPROVAL") throw new Error("승인 대기 상태가 아닙니다");
  await setStatus(id, "REPAIRING", me.id);
  await sendNotice(await techIds(id), `[대륙기계] ${m.model} #${m.number} 승인 완료. 수리를 시작하세요.`, machinePath(id));
  revalidatePath(machinePath(id));
  revalidatePath("/approvals");
  revalidatePath("/machines");
}

/** 사무실: 한 단계 되돌리기 */
export async function stepBack(formData: FormData) {
  const me = await requireOffice();
  const id = str(formData, "machineId");
  const m = await db.machine.findUniqueOrThrow({ where: { id } });
  const i = STATUS_ORDER.indexOf(m.status);
  if (i > 0) await setStatus(id, STATUS_ORDER[i - 1], me.id);
  revalidatePath(machinePath(id));
}

/* ───────── 담당 기사 ───────── */

export async function addTechnician(formData: FormData) {
  const me = await requireUser();
  const machineId = str(formData, "machineId");
  const userId = str(formData, "userId") || me.id;
  const m = await db.machine.findUniqueOrThrow({ where: { id: machineId } });
  await db.machineTechnician.upsert({
    where: { machineId_userId: { machineId, userId } },
    create: { machineId, userId },
    update: {},
  });
  if (userId !== me.id) await sendNotice([userId], `[대륙기계] ${m.model} #${m.number} 수리에 배정되었습니다.`, machinePath(machineId));
  revalidatePath(machinePath(machineId));
}

export async function removeTechnician(formData: FormData) {
  await requireUser();
  const machineId = str(formData, "machineId");
  const userId = str(formData, "userId");
  await db.machineTechnician.deleteMany({ where: { machineId, userId } });
  revalidatePath(machinePath(machineId));
}

/* ───────── 수리 항목 ───────── */

export async function addItem(formData: FormData) {
  await requireUser();
  const machineId = str(formData, "machineId");
  const partName = str(formData, "partName");
  if (!partName) return;
  const max = await db.repairItem.aggregate({ where: { machineId }, _max: { sortOrder: true } });
  await db.repairItem.create({
    data: {
      machineId,
      partName,
      quantity: str(formData, "quantity") || "1EA",
      spec: str(formData, "spec") || null,
      sortOrder: (max._max.sortOrder ?? 0) + 1,
    },
  });
  revalidatePath(machinePath(machineId));
}

export async function updateItem(formData: FormData) {
  await requireUser();
  const id = str(formData, "itemId");
  const it = await db.repairItem.update({
    where: { id },
    data: { partName: str(formData, "partName"), quantity: str(formData, "quantity") || "1EA", spec: str(formData, "spec") || null },
  });
  revalidatePath(machinePath(it.machineId));
}

export async function deleteItem(formData: FormData) {
  await requireUser();
  const it = await db.repairItem.delete({ where: { id: str(formData, "itemId") } });
  revalidatePath(machinePath(it.machineId));
}

export async function toggleItem(formData: FormData) {
  const me = await requireUser();
  const id = str(formData, "itemId");
  const cur = await db.repairItem.findUniqueOrThrow({ where: { id }, include: { machine: true } });
  if (cur.machine.status !== "REPAIRING") throw new Error("교체완료 체크는 수리중 단계에서만 가능합니다");
  const replaced = !cur.replaced;
  await db.repairItem.update({
    where: { id },
    data: { replaced, replacedById: replaced ? me.id : null, replacedAt: replaced ? new Date() : null },
  });
  revalidatePath(machinePath(cur.machineId));
}

/* ───────── 알림 ───────── */

export async function markNoticesRead() {
  const me = await requireUser();
  await db.notice.updateMany({ where: { userId: me.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/me");
}
