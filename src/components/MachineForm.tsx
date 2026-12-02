"use client";
import { useState } from "react";
import type { Machine } from "@prisma/client";
import { MODELS, ORIGINS, fmtDate } from "@/lib/labels";

export default function MachineForm({ action, m, submitLabel }: { action: (f: FormData) => void; m?: Machine; submitLabel: string }) {
  const [own, setOwn] = useState(m?.ownership ?? "CENTER");
  const originKnown = !m || ORIGINS.includes(m.origin);
  const [origin, setOrigin] = useState(m ? (originKnown ? m.origin : "기타") : ORIGINS[0]);
  return (
    <form action={action}>
      {m && <input type="hidden" name="machineId" value={m.id} />}
      <div className="row2">
        <div>
          <label className="f" htmlFor="model">모델 <span className="req">*</span></label>
          <input className="in" id="model" name="model" list="models" defaultValue={m?.model ?? ""} placeholder="예: 200P" required />
          <datalist id="models">{MODELS.map((x) => <option key={x} value={x} />)}</datalist>
        </div>
        <div>
          <label className="f" htmlFor="number">장비 번호 <span className="req">*</span></label>
          <input className="in" id="number" name="number" defaultValue={m?.number ?? ""} placeholder="예: 14" required />
        </div>
      </div>
      <label className="f" htmlFor="origin">어디서 왔나요 <span className="req">*</span></label>
      <select className="in" id="origin" name="origin" value={origin} onChange={(e) => setOrigin(e.target.value)}>
        {ORIGINS.map((x) => <option key={x}>{x}</option>)}
        <option value="기타">기타 (직접 입력)</option>
      </select>
      {origin === "기타" && (
        <input className="in" name={m ? "origin" : "originOther"} defaultValue={originKnown ? "" : m?.origin} placeholder="출처 직접 입력" style={{ marginTop: 8 }} required />
      )}
      <label className="f" htmlFor="arrivedAt">입고일 <span className="req">*</span></label>
      <input className="in" id="arrivedAt" name="arrivedAt" type="date" defaultValue={fmtDate(m?.arrivedAt ?? new Date())} required />
      <label className="f">소유</label>
      <div className="seg">
        <label><input type="radio" name="ownership" value="CENTER" checked={own === "CENTER"} onChange={() => setOwn("CENTER")} />센터 장비</label>
        <label><input type="radio" name="ownership" value="CUSTOMER" checked={own === "CUSTOMER"} onChange={() => setOwn("CUSTOMER")} />고객 장비</label>
      </div>
      {own === "CUSTOMER" && (
        <>
          <label className="f" htmlFor="ownerName">고객 이름</label>
          <input className="in" id="ownerName" name="ownerName" defaultValue={m?.ownerName ?? ""} />
          <label className="f" htmlFor="ownerPhone">고객 전화번호</label>
          <input className="in" id="ownerPhone" name="ownerPhone" type="tel" defaultValue={m?.ownerPhone ?? ""} placeholder="010-0000-0000" />
        </>
      )}
      <label className="f" htmlFor="note">메모</label>
      <textarea className="in" id="note" name="note" defaultValue={m?.note ?? ""} placeholder="특이사항" />
      <div style={{ height: 20 }} />
      <button className="btn">{submitLabel}</button>
    </form>
  );
}
