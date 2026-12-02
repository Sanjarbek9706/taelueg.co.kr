"use client";
import { useState } from "react";
import { saveProfile } from "@/app/actions";

const POS = ["수리 기사", "수리 팀장", "사무실", "대표"];

export default function ProfileForm({
  name,
  phone,
  position,
  submitLabel,
  fromKakao,
}: {
  name: string;
  phone: string;
  position: string;
  submitLabel: string;
  fromKakao?: boolean;
}) {
  const isOther = !!position && !POS.includes(position);
  const [pos, setPos] = useState(isOther ? "기타" : position);
  return (
    <form action={saveProfile}>
      <label className="f" htmlFor="name">
        이름 <span className="req">*</span> {fromKakao && <span className="note">(카카오에서 가져옴)</span>}
      </label>
      <input className="in" id="name" name="name" defaultValue={name} required />
      <label className="f" htmlFor="phone">
        전화번호 <span className="req">*</span>
      </label>
      <input className="in" id="phone" name="phone" type="tel" inputMode="tel" placeholder="010-0000-0000" defaultValue={phone} required />
      <label className="f">
        직책 <span className="req">*</span>
      </label>
      <div className="pos">
        {[...POS, "기타"].map((p) => (
          <label key={p}>
            <input type="radio" name="position" value={p} checked={pos === p} onChange={() => setPos(p)} required />
            {p}
          </label>
        ))}
      </div>
      {pos === "기타" && (
        <input className="in" name="positionOther" placeholder="직책 직접 입력 (예: 용접 담당)" defaultValue={isOther ? position : ""} style={{ marginTop: 8 }} required />
      )}
      <div style={{ height: 18 }} />
      <button className="btn">{submitLabel}</button>
    </form>
  );
}
