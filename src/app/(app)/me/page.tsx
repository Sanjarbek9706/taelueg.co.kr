import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fmtShort } from "@/lib/labels";
import { markNoticesRead } from "@/app/actions";
import ProfileForm from "@/components/ProfileForm";
import { Avatar, Bar } from "@/components/ui";

export default async function Me({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const me = await requireUser();
  const { saved } = await searchParams;
  const [notices, pendingUsers] = await Promise.all([
    db.notice.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, take: 30 }),
    me.role === "OFFICE" ? db.user.count({ where: { approved: false, position: { not: null } } }) : 0,
  ]);
  const unread = notices.filter((x) => !x.readAt).length;
  return (
    <>
      <Bar title="내 정보" />
      <main className="main">
        {saved && <div className="banner ok">✓ <div>저장되었습니다</div></div>}
        <div className="box" style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Avatar id={me.id} name={me.name} lg />
          <div>
            <b style={{ fontSize: 18 }}>{me.name}</b>
            <div className="sp">{me.position} · {me.role === "OFFICE" ? "사무실 권한" : "기사 권한"} · {me.kakaoId?.startsWith("dev-") ? "개발용 계정" : "카카오 로그인"}</div>
          </div>
        </div>

        {me.role === "OFFICE" && (
          <Link href="/users" className="box" style={{ display: "flex", alignItems: "center" }}>
            <b style={{ flex: 1 }}>사용자 관리 (승인·권한)</b>
            {pendingUsers > 0 && <span className="st s-AWAITING_APPROVAL">승인 대기 {pendingUsers}</span>}
            <span style={{ marginLeft: 8 }}>›</span>
          </Link>
        )}

        <div className="box">
          <h2>알림<small>{unread ? `안 읽음 ${unread}` : "모두 읽음"}</small></h2>
          {notices.length === 0 && <p className="sp">알림이 없습니다</p>}
          {notices.map((x) => (
            <Link key={x.id} href={x.link || "#"} style={{ display: "block", padding: "6px 0", borderTop: "1px solid var(--line)", fontWeight: x.readAt ? 400 : 700 }}>
              {x.message}
              <div className="sp">{fmtShort(x.createdAt)}</div>
            </Link>
          ))}
          {unread > 0 && (
            <form action={markNoticesRead} style={{ marginTop: 8 }}>
              <button className="btn sm ghost">모두 읽음으로 표시</button>
            </form>
          )}
          <p className="note">카카오톡 알림톡은 카카오 비즈니스 인증 후 연결됩니다</p>
        </div>

        <div className="box">
          <h2>내 정보 수정</h2>
          <ProfileForm name={me.name} phone={me.phone ?? ""} position={me.position ?? ""} submitLabel="저장" />
        </div>

        <form method="post" action="/api/auth/logout">
          <button className="btn ghost">로그아웃</button>
        </form>
      </main>
    </>
  );
}
