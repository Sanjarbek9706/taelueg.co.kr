"use client";
import { useState } from "react";
import { deleteItem, toggleItem, updateItem } from "@/app/actions";

export default function ItemRow({
  item,
  canCheck,
  canEdit,
  replacedByName,
}: {
  item: { id: string; partName: string; quantity: string; spec: string | null; replaced: boolean };
  canCheck: boolean;
  canEdit: boolean;
  replacedByName?: string;
}) {
  const [edit, setEdit] = useState(false);
  if (edit)
    return (
      <form action={async (f) => { await updateItem(f); setEdit(false); }} className="add" style={{ marginTop: 6 }}>
        <input type="hidden" name="itemId" value={item.id} />
        <input className="in" name="partName" defaultValue={item.partName} required />
        <input className="in" name="quantity" defaultValue={item.quantity} />
        <input className="in" name="spec" defaultValue={item.spec ?? ""} placeholder="규격" />
        <div className="row2" style={{ gridColumn: "1 / -1" }}>
          <button type="button" className="btn ghost" onClick={() => setEdit(false)}>취소</button>
          <button className="btn">저장</button>
        </div>
      </form>
    );
  return (
    <div className="it">
      <form action={toggleItem}>
        <input type="hidden" name="itemId" value={item.id} />
        <button className={`ck ${item.replaced ? "on" : ""}`} disabled={!canCheck} aria-label="교체완료">{item.replaced ? "✓" : ""}</button>
      </form>
      <div className={`nm ${item.replaced ? "done" : ""}`} onClick={() => canEdit && setEdit(true)} style={{ cursor: canEdit ? "pointer" : undefined }}>
        {item.partName} <span className="q">{item.quantity}</span>
        {(item.spec || (item.replaced && replacedByName)) && (
          <div className="sp">
            {item.spec}
            {item.spec && item.replaced && replacedByName ? " · " : ""}
            {item.replaced && replacedByName ? `교체: ${replacedByName}` : ""}
          </div>
        )}
      </div>
      {canEdit && (
        <form action={deleteItem} onSubmit={(e) => { if (!window.confirm(`${item.partName} 항목을 삭제할까요?`)) e.preventDefault(); }}>
          <input type="hidden" name="itemId" value={item.id} />
          <button className="x" aria-label="삭제">✕</button>
        </form>
      )}
    </div>
  );
}
