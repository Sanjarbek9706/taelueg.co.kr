// 개발·시연용 예시 데이터 (운영 DB 에서는 실행하지 마세요)
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  if ((await db.machine.count()) > 0) {
    console.log("이미 데이터가 있어 건너뜁니다");
    return;
  }
  const mk = (name: string, position: string, role: "TECH" | "OFFICE", phone: string) =>
    db.user.create({ data: { name, position, role, phone, approved: true, kakaoId: `dev-${name}` } });
  const office = await mk("이사무", "사무실", "OFFICE", "010-5555-0200");
  const kim = await mk("김기사", "수리 팀장", "TECH", "010-5555-0101");
  const park = await mk("박기사", "수리 기사", "TECH", "010-5555-0102");

  const machines = [
    { model: "200P", number: "12", origin: "영천본소", status: "REPAIRING", techs: [kim, park], items: [["베어링", "2EA", "UC207", true], ["칼날", "14EA", null, true], ["회전칼", "2EA", null, false], ["플랫", "3EA", null, false]] },
    { model: "140P", number: "7", origin: "세종", status: "AWAITING_APPROVAL", owner: ["김철수", "010-5555-1234"], techs: [park], items: [["카브레타", "1EA", null, false], ["스타트모터", "1EA", null, false], ["칼날", "12EA", null, false]] },
    { model: "18TRC", number: "3", origin: "광주", status: "INSPECTING", owner: ["박영희", "010-5555-8821"], techs: [kim], items: [["베어링", "4EA", "UC209", false]] },
    { model: "23TRC", number: "2", origin: "순창", status: "RECEIVED", techs: [], items: [] },
  ] as const;

  for (const m of machines) {
    await db.machine.create({
      data: {
        model: m.model,
        number: m.number,
        origin: m.origin,
        status: m.status,
        arrivedAt: new Date("2026-11-16T00:00:00Z"),
        ownership: "owner" in m ? "CUSTOMER" : "CENTER",
        ownerName: "owner" in m ? m.owner[0] : null,
        ownerPhone: "owner" in m ? m.owner[1] : null,
        createdById: office.id,
        technicians: { create: m.techs.map((t) => ({ userId: t.id })) },
        items: {
          create: m.items.map(([partName, quantity, spec, replaced], i) => ({
            partName, quantity, spec, replaced, sortOrder: i, replacedById: replaced ? kim.id : null, replacedAt: replaced ? new Date() : null,
          })),
        },
        history: { create: { to: m.status, changedById: office.id } },
      },
    });
  }
  console.log("예시 데이터 생성 완료");
}

main().finally(() => db.$disconnect());
