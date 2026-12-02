import Link from "next/link";
import { notFound } from "next/navigation";
import type { PhotoStage } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { STATUS_LABEL, fmtDate, fmtShort, userColor } from "@/lib/labels";
import { addItem, addTechnician, advance, approveRepair, removeTechnician, stepBack } from "@/app/actions";
import { Avatar, Bar, StatusBadge, Steps } from "@/components/ui";
import ItemRow from "@/components/ItemRow";
import PhotoSection from "@/components/PhotoSection";

export default async function MachineDetail({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  const m = await db.machine.findUnique({
    where: { id },
    include: {
      items: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], include: { replacedBy: { select: { name: true } } } },
      technicians: { orderBy: { addedAt: "asc" }, include: { user: { select: { id: true, name: true, position: true } } } },
      photos: {
        orderBy: { createdAt: "desc" },
        select: { id: true, stage: true, memo: true, createdAt: true, uploadedBy: { select: { id: true, name: true } } },
      },
      history: { orderBy: { createdAt: "desc" }, take: 10, include: { changedBy: { select: { name: true } } } },
    },
  });
  if (!m) notFound();

  const office = me.role === "OFFICE";
  const n = m.items.length;
  const d = m.items.filter((i) => i.replaced).length;
  const editable = m.status !== "DONE";
  const onTeam = m.technicians.some((t) => t.userId === me.id);
  const others = await db.user.findMany({
    where: { approved: true, role: "TECH", id: { notIn: m.technicians.map((t) => t.userId) } },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  const photoCount = (uid: string) => m.photos.filter((p) => p.uploadedBy.id === uid).length;
  const initialStage: PhotoStage = m.status === "REPAIRING" ? "DURING" : m.status === "DONE" ? "AFTER" : "BEFORE";

  let action: React.ReactNode = null;
  if (m.status === "RECEIVED") action = <button className="btn">점검 시작</button>;
  else if (m.status === "INSPECTING") action = <button className="btn" disabled={!n}>사무실로 보내기 (승인 요청)</button>;
  else if (m.status === "REPAIRING")
    action = <button className="btn ok" disabled={d !== n}>수리 완료 처리{d !== n ? ` (${n - d}개 남음)` : ""}</button>;

  return (
    <>
      <Bar
        title={`${m.model} #${m.number}`}
        back="/machines"
        right={
          <>
            <StatusBadge s={m.status} />
            <Link href={`/machines/${m.id}/edit`} className="btn sm ghost">수정</Link>
          </>
        }
      />
      <main className="main">
        <Steps s={m.status} />

        <div className="box">
          <dl>
            <dt>입고일</dt><dd>{fmtDate(m.arrivedAt)}</dd>
            <dt>출처</dt><dd>{m.origin}</dd>
            <dt>소유</dt><dd>{m.ownership === "CENTER" ? "센터 장비" : "고객 장비"}</dd>
            {m.ownership === "CUSTOMER" && (
              <>
                <dt>고객</dt><dd>{m.ownerName || "-"}</dd>
                <dt>전화</dt><dd>{m.ownerPhone ? <a href={`tel:${m.ownerPhone}`}>{m.ownerPhone}</a> : "-"}</dd>
              </>
            )}
            {m.note && (<><dt>메모</dt><dd>{m.note}</dd></>)}
          </dl>
        </div>

        <div className="box">
          <h2>담당 기사<small>{m.technicians.length}명 · 함께 수리</small></h2>
          <div className="team">
            {m.technicians.map((t) => (
              <div className="mate" key={t.userId}>
                <Avatar id={t.user.id} name={t.user.name} lg />
                <div style={{ flex: 1 }}>
                  <b>{t.user.name}</b>
                  <div className="sp">{t.user.position} · 사진 {photoCount(t.user.id)}장</div>
                </div>
                {(office || t.userId === me.id) && (
                  <form action={removeTechnician}>
                    <input type="hidden" name="machineId" value={m.id} />
                    <input type="hidden" name="userId" value={t.userId} />
                    <button className="x" aria-label="빼기">✕</button>
                  </form>
                )}
              </div>
            ))}
          </div>
          {editable && (
            <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
              {me.role === "TECH" && !onTeam && (
                <form action={addTechnician}>
                  <input type="hidden" name="machineId" value={m.id} />
                  <button className="btn sm">+ 나도 참여</button>
                </form>
              )}
              {others.length > 0 && (
                <form action={addTechnician} style={{ display: "flex", gap: 6, flex: 1 }}>
                  <input type="hidden" name="machineId" value={m.id} />
                  <select className="in" name="userId" style={{ height: 36 }} required defaultValue="">
                    <option value="" disabled>기사 선택</option>
                    {others.filter((o) => o.id !== me.id).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                  <button className="btn sm ghost">기사 추가</button>
                </form>
              )}
            </div>
          )}
        </div>

        <div className="box">
          <h2>수리 항목<small>{n ? `${d}/${n} 교체완료` : "아직 없음"}</small></h2>
          {m.items.map((i) => (
            <ItemRow
              key={i.id}
              item={i}
              canCheck={m.status === "REPAIRING"}
              canEdit={editable}
              replacedByName={i.replacedBy?.name}
            />
          ))}
          {editable && (
            <form action={addItem} className="add">
              <input type="hidden" name="machineId" value={m.id} />
              <input className="in" name="partName" placeholder="부품명 (예: 베어링)" required />
              <input className="in" name="quantity" placeholder="2EA" />
              <input className="in" name="spec" placeholder="규격 (UC207)" />
              <button className="btn">항목 추가</button>
            </form>
          )}
          {m.status !== "REPAIRING" && m.status !== "DONE" && <p className="note">교체완료 체크는 수리중 단계에서 할 수 있습니다</p>}
        </div>

        <PhotoSection
          machineId={m.id}
          initialStage={initialStage}
          canDeleteAll={office}
          photos={m.photos.map((p) => ({
            id: p.id,
            stage: p.stage,
            memo: p.memo,
            time: fmtShort(p.createdAt),
            mine: p.uploadedBy.id === me.id,
            by: { id: p.uploadedBy.id, name: p.uploadedBy.name, color: userColor(p.uploadedBy.id) },
          }))}
        />

        {m.status === "AWAITING_APPROVAL" &&
          (office ? (
            <form action={approveRepair}>
              <input type="hidden" name="machineId" value={m.id} />
              <button className="btn ok">고객 승인 완료 · 수리 시작</button>
            </form>
          ) : (
            <div className="banner">⏳ <div>사무실에서 <b>고객 승인</b>을 받는 중입니다</div></div>
          ))}
        {m.status === "DONE" && <div className="banner ok">✓ <div><b style={{ color: "var(--ok)" }}>수리 완료</b> · 출고 대기</div></div>}
        {action && (
          <form action={advance}>
            <input type="hidden" name="machineId" value={m.id} />
            {action}
          </form>
        )}
        {office && m.status !== "RECEIVED" && (
          <form action={stepBack} style={{ marginTop: 8 }}>
            <input type="hidden" name="machineId" value={m.id} />
            <button className="btn ghost sm" style={{ width: "100%" }}>한 단계 되돌리기 (사무실)</button>
          </form>
        )}

        <div className="box" style={{ marginTop: 12 }}>
          <h2>진행 기록</h2>
          {m.history.map((h) => (
            <div key={h.id} className="sp" style={{ padding: "3px 0" }}>
              {fmtShort(h.createdAt)} · {h.from ? `${STATUS_LABEL[h.from]} → ` : ""}{STATUS_LABEL[h.to]} · {h.changedBy?.name ?? "-"}
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
