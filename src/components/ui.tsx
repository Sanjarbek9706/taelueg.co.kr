import Link from "next/link";
import type { MachineStatus } from "@prisma/client";
import { STATUS_LABEL, STATUS_ORDER, userColor } from "@/lib/labels";

export function Avatar({ id, name, lg }: { id: string; name: string; lg?: boolean }) {
  return (
    <i className={`av${lg ? " lg" : ""}`} style={{ background: userColor(id) }}>
      {(name || "?").slice(0, 1)}
    </i>
  );
}

export function StatusBadge({ s }: { s: MachineStatus }) {
  return <span className={`st s-${s}`}>{STATUS_LABEL[s]}</span>;
}

export function Steps({ s }: { s: MachineStatus }) {
  const cur = STATUS_ORDER.indexOf(s);
  return (
    <div className="steps">
      {STATUS_ORDER.map((x, i) => (
        <div key={x} className={i < cur ? "d" : i === cur ? "c" : ""}>
          {STATUS_LABEL[x]}
        </div>
      ))}
    </div>
  );
}

export function Bar({ title, back, right, logo }: { title: React.ReactNode; back?: string; right?: React.ReactNode; logo?: boolean }) {
  return (
    <header className="bar">
      {back && (
        <Link className="back" href={back} aria-label="뒤로">
          ‹
        </Link>
      )}
      <h1>
        {logo && <img className="mk" src="/mark.png" alt="" />}
        {title}
      </h1>
      {right}
    </header>
  );
}

export const KakaoIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
    <path fill="#191919" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-1 3.6c-.1.3.3.6.6.4l4.2-2.8c.5.1 1 .1 1.5.1 5.5 0 10-3.6 10-8S17.5 3 12 3z" />
  </svg>
);
