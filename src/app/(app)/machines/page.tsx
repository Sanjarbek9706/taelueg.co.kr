import Link from "next/link";
import type { MachineStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { STATUS_LABEL, STATUS_ORDER, fmtDate } from "@/lib/labels";
import { Avatar, Bar, StatusBadge } from "@/components/ui";

export default async function Machines({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; mine?: string }> }) {
  const me = await requireUser();
  const sp = await searchParams;
  const status = STATUS_ORDER.includes(sp.status as MachineStatus) ? (sp.status as MachineStatus) : undefined;
  const q = (sp.q || "").trim();
  const mine = sp.mine === "1";

  const where = {
    ...(status ? { status } : {}),
    ...(mine ? { technicians: { some: { userId: me.id } } } : {}),
    ...(q
      ? { OR: [{ model: { contains: q, mode: "insensitive" as const } }, { number: { contains: q } }, { origin: { contains: q } }, { ownerName: { contains: q } }] }
      : {}),
  };
  const [machines, counts] = await Promise.all([
    db.machine.findMany({
      where,
      orderBy: [{ arrivedAt: "desc" }, { createdAt: "desc" }],
      take: 200,
      select: {
        id: true, model: true, number: true, origin: true, ownership: true, ownerName: true, arrivedAt: true, status: true,
        items: { select: { replaced: true } },
        technicians: { select: { user: { select: { id: true, name: true } } } },
      },
    }),
    db.machine.groupBy({ by: ["status"], _count: true }),
  ]);
  const cnt = Object.fromEntries(counts.map((c) => [c.status, c._count])) as Record<string, number>;
  const total = counts.reduce((a, c) => a + c._count, 0);
  const href = (s?: string) => {
    const u = new URLSearchParams();
    if (s) u.set("status", s);
    if (q) u.set("q", q);
    if (mine) u.set("mine", "1");
    return `/machines${u.size ? "?" + u : ""}`;
  };

  return (
    <>
      <Bar title="장비 목록" logo right={<span className="st s-REPAIRING">{me.name}</span>} />
      <main className="main">
        {me.role === "OFFICE" && (cnt.AWAITING_APPROVAL ?? 0) > 0 && (
          <Link href="/approvals" className="banner">⏳ <div>고객 승인 대기 <b style={{ color: "var(--warn)" }}>{cnt.AWAITING_APPROVAL}대</b> · 승인함에서 처리하세요</div></Link>
        )}
        <form style={{ display: "flex", gap: 6, marginBottom: 10 }}>
          {status && <input type="hidden" name="status" value={status} />}
          <input className="in" name="q" defaultValue={q} placeholder="모델, 번호, 출처, 고객 이름 검색" style={{ height: 42 }} />
          {mine && <input type="hidden" name="mine" value="1" />}
          <button className="btn sm" style={{ flex: "none", whiteSpace: "nowrap" }}>검색</button>
        </form>
        <div className="chips">
          <Link className={`chip ${mine ? "on" : ""}`} href={(() => { const u = new URLSearchParams(); if (status) u.set("status", status); if (q) u.set("q", q); if (!mine) u.set("mine", "1"); return `/machines${u.size ? "?" + u : ""}`; })()}>
            {mine ? "✓ " : ""}내 장비
          </Link>
          <Link className={`chip ${!status ? "on" : ""}`} href={href()}>전체 {total}</Link>
          {STATUS_ORDER.map((s) => (
            <Link key={s} className={`chip ${status === s ? "on" : ""}`} href={href(s)}>
              {STATUS_LABEL[s]} {cnt[s] ?? 0}
            </Link>
          ))}
        </div>
        {machines.length === 0 && <div className="empty">해당하는 장비가 없습니다</div>}
        {machines.map((m) => {
          const n = m.items.length;
          const d = m.items.filter((i) => i.replaced).length;
          return (
            <Link key={m.id} href={`/machines/${m.id}`} className="m">
              <div className="t">
                <b>{m.model}</b>
                <span className="no">#{m.number}</span>
                <StatusBadge s={m.status} />
              </div>
              <div className="sub">
                {m.origin} · {m.ownership === "CENTER" ? "센터 장비" : `고객 ${m.ownerName ?? ""}`} · 입고 {fmtDate(m.arrivedAt).slice(5).replace("-", "/")}
              </div>
              {m.technicians.length > 0 && (
                <div className="sub" style={{ display: "flex", alignItems: "center", gap: 3 }}>
                  {m.technicians.map((t) => <Avatar key={t.user.id} id={t.user.id} name={t.user.name} />)}
                  <span style={{ marginLeft: 4 }}>{m.technicians.map((t) => t.user.name).join(", ")}</span>
                </div>
              )}
              {n ? (
                <>
                  <div className="prog"><i style={{ width: `${(d / n) * 100}%` }} /></div>
                  <div className="sub">수리 항목 {d}/{n} 교체완료</div>
                </>
              ) : (
                <div className="sub">수리 항목 없음 · 점검 필요</div>
              )}
            </Link>
          );
        })}
      </main>
    </>
  );
}
