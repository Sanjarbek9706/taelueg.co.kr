"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const I = {
  list: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></svg>,
  plus: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 8v8M8 12h8" /></svg>,
  ok: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3 8-8" /><path d="M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>,
  me: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>,
};

export default function Nav({ waiting, unread }: { waiting: number; unread: number }) {
  const p = usePathname();
  const item = (href: string, icon: React.ReactNode, label: string, dot?: number, exact?: boolean) => {
    const on = exact ? p === href : p.startsWith(href);
    return (
      <Link href={href} className={on ? "on" : ""}>
        {icon}
        {label}
        {dot ? <span className="dot">{dot}</span> : null}
      </Link>
    );
  };
  const onList = p.startsWith("/machines") && p !== "/machines/new";
  return (
    <nav className="nav">
      <div>
        <Link href="/machines" className={onList ? "on" : ""}>{I.list}장비 목록</Link>
        {item("/machines/new", I.plus, "입고 등록", 0, true)}
        {item("/approvals", I.ok, "승인함", waiting)}
        {item("/me", I.me, "내 정보", unread)}
      </div>
    </nav>
  );
}
