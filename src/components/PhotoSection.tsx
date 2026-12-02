"use client";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type P = { id: string; stage: "BEFORE" | "DURING" | "AFTER"; by: { id: string; name: string; color: string }; time: string; memo: string | null; mine: boolean };
const STAGES = [
  ["BEFORE", "수리 전"],
  ["DURING", "수리 중"],
  ["AFTER", "수리 후"],
] as const;

export default function PhotoSection({ machineId, photos, initialStage, canDeleteAll }: { machineId: string; photos: P[]; initialStage: P["stage"]; canDeleteAll: boolean }) {
  const router = useRouter();
  const [stage, setStage] = useState<P["stage"]>(initialStage);
  const [who, setWho] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [view, setView] = useState<P | null>(null);
  const [memo, setMemo] = useState("");
  const cam = useRef<HTMLInputElement>(null);
  const album = useRef<HTMLInputElement>(null);

  const inStage = photos.filter((p) => p.stage === stage);
  const people = useMemo(() => {
    const m = new Map<string, P["by"] & { n: number }>();
    for (const p of inStage) m.set(p.by.id, { ...p.by, n: (m.get(p.by.id)?.n ?? 0) + 1 });
    return [...m.values()];
  }, [inStage]);
  const shown = who ? inStage.filter((p) => p.by.id === who) : inStage;
  const label = STAGES.find((s) => s[0] === stage)![1];

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setErr("");
    setBusy(`${files.length}장 올리는 중…`);
    const fd = new FormData();
    fd.set("machineId", machineId);
    fd.set("stage", stage);
    if (memo.trim()) fd.set("memo", memo.trim());
    for (const f of Array.from(files)) fd.append("files", f);
    try {
      const r = await fetch("/api/photos", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "업로드 실패");
      setMemo("");
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "업로드 실패");
    } finally {
      setBusy("");
      if (cam.current) cam.current.value = "";
      if (album.current) album.current.value = "";
    }
  }

  async function remove(p: P) {
    if (!window.confirm("이 사진을 삭제할까요?")) return;
    const r = await fetch(`/api/photos/${p.id}`, { method: "DELETE" });
    if (r.ok) {
      setView(null);
      router.refresh();
    } else setErr("삭제 실패");
  }

  return (
    <div className="box">
      <h2>사진</h2>
      <div className="tabs">
        {STAGES.map(([k, t]) => (
          <button key={k} className={stage === k ? "on" : ""} onClick={() => { setStage(k); setWho(""); }}>
            {t} {photos.filter((p) => p.stage === k).length}
          </button>
        ))}
      </div>
      {people.length > 1 && (
        <div className="chips">
          <button className={`chip ${who ? "" : "on"}`} onClick={() => setWho("")}>전체 {inStage.length}</button>
          {people.map((u) => (
            <button key={u.id} className={`chip ${who === u.id ? "on" : ""}`} onClick={() => setWho(u.id)}>
              <i className="av" style={{ background: u.color }}>{u.name.slice(0, 1)}</i>
              {u.name} {u.n}
            </button>
          ))}
        </div>
      )}
      <input className="in" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="메모 (선택) 예: 베어링 마모 부위" style={{ height: 42, marginBottom: 8 }} />
      <button className="btn red" onClick={() => cam.current?.click()} disabled={!!busy} style={{ marginBottom: 10 }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><circle cx="12" cy="13" r="4" /></svg>
        {busy || `${label} 사진 촬영`}
      </button>
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => upload(e.target.files)} />
      <input ref={album} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
      {err && <p className="err">{err}</p>}
      <div className="grid">
        <button type="button" className="up" onClick={() => album.current?.click()} disabled={!!busy}>
          <span><b>+</b>앨범에서</span>
        </button>
        {shown.map((p) => (
          <button type="button" key={p.id} className="ph" onClick={() => setView(p)}>
            <img src={`/api/photos/${p.id}/thumb`} alt="" loading="lazy" />
            <span className="tm">{p.time}</span>
            <span className="by"><i className="av" style={{ background: p.by.color }}>{p.by.name.slice(0, 1)}</i>{p.by.name}</span>
          </button>
        ))}
      </div>
      {inStage.length > 0 && <p className="note">사진마다 올린 사람 이름이 표시됩니다 · 누르면 크게 보기/다운로드</p>}

      {view && (
        <div className="viewer" onClick={() => setView(null)}>
          <img src={`/api/photos/${view.id}`} alt="" />
          <div className="vb" onClick={(e) => e.stopPropagation()}>
            <div className="sp">
              {view.by.name} · {view.time}
              {view.memo ? ` · ${view.memo}` : ""}
            </div>
            <a className="btn sm ghost" href={`/api/photos/${view.id}?download=1`}>다운로드</a>
            {(view.mine || canDeleteAll) && <button className="btn sm red" onClick={() => remove(view)}>삭제</button>}
            <button className="btn sm ghost" onClick={() => setView(null)}>닫기</button>
          </div>
        </div>
      )}
    </div>
  );
}
