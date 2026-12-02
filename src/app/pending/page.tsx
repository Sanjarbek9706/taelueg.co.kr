import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { Bar } from "@/components/ui";

export default async function Pending() {
  const me = await currentUser();
  if (!me) redirect("/login");
  if (!me.position || !me.phone) redirect("/onboarding");
  if (me.approved) redirect("/machines");
  return (
    <div className="shell">
      <Bar title="승인 대기" />
      <main className="main">
        <div className="banner">⏳ <div><b>{me.name}</b>님({me.position}), 가입 신청이 접수되었습니다. 사무실에서 승인하면 사용할 수 있습니다.</div></div>
        <a className="btn ghost" href="/pending">새로고침</a>
        <form method="post" action="/api/auth/logout" style={{ marginTop: 8 }}>
          <button className="btn ghost">로그아웃</button>
        </form>
      </main>
    </div>
  );
}
