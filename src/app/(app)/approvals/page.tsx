import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { approveRepair } from "@/app/actions";
import { Bar, StatusBadge } from "@/components/ui";

export default async function Approvals() {
  const me = await requireUser();
  const list = await db.machine.findMany({
    where: { status: "AWAITING_APPROVAL" },
    orderBy: { updatedAt: "asc" },
    include: { items: { orderBy: { sortOrder: "asc" } }, technicians: { include: { user: { select: { name: true } } } } },
  });
  return (
    <>
      <Bar title="승인함" />
      <main className="main">
        <p className="sp" style={{ margin: "0 0 12px", fontSize: 15 }}>
          기사가 점검을 마친 장비입니다. 고객(또는 센터)에게 확인 후 승인하면 담당 기사에게 &quot;수리 시작&quot; 알림이 갑니다.
        </p>
        {list.length === 0 && <div className="empty">승인 대기 중인 장비가 없습니다 ✓</div>}
        {list.map((m) => (
          <div className="box" key={m.id}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <b style={{ fontSize: 18 }}>{m.model} #{m.number}</b>
              <StatusBadge s={m.status} />
            </div>
            <div className="sp" style={{ margin: "2px 0 8px" }}>
              {m.origin} · {m.ownership === "CENTER" ? "센터 장비" : `고객 ${m.ownerName ?? ""} · ${m.ownerPhone ?? ""}`}
              {m.technicians.length > 0 && ` · 기사 ${m.technicians.map((t) => t.user.name).join(", ")}`}
            </div>
            <ul style={{ margin: "0 0 12px", paddingLeft: 18, fontSize: 15 }}>
              {m.items.map((i) => (
                <li key={i.id}>{i.partName} {i.quantity}{i.spec ? ` (${i.spec})` : ""}</li>
              ))}
            </ul>
            <div className="row2">
              <Link className="btn ghost" href={`/machines/${m.id}`}>상세 보기</Link>
              {me.role === "OFFICE" ? (
                <form action={approveRepair}>
                  <input type="hidden" name="machineId" value={m.id} />
                  <button className="btn ok">승인 · 수리 시작</button>
                </form>
              ) : (
                <button className="btn" disabled>사무실만 승인</button>
              )}
            </div>
          </div>
        ))}
      </main>
    </>
  );
}
