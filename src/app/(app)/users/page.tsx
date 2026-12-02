import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { setUserAccess } from "@/app/actions";
import { Avatar, Bar } from "@/components/ui";

export default async function Users() {
  const me = await requireUser();
  if (me.role !== "OFFICE") redirect("/me");
  const users = await db.user.findMany({ where: { position: { not: null } }, orderBy: [{ approved: "asc" }, { createdAt: "desc" }] });
  return (
    <>
      <Bar title="사용자 관리" back="/me" />
      <main className="main">
        {users.map((u) => (
          <form key={u.id} action={setUserAccess} className="box">
            <input type="hidden" name="userId" value={u.id} />
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Avatar id={u.id} name={u.name} lg />
              <div style={{ flex: 1 }}>
                <b>{u.name}</b> {!u.approved && <span className="st s-AWAITING_APPROVAL">승인 대기</span>}
                <div className="sp">{u.position} · {u.phone}</div>
              </div>
            </div>
            <div className="row2" style={{ marginTop: 10 }}>
              <select className="in" name="role" defaultValue={u.role} style={{ height: 40 }} disabled={u.id === me.id}>
                <option value="TECH">기사 권한</option>
                <option value="OFFICE">사무실 권한</option>
              </select>
              {u.approved ? (
                <select className="in" name="approved" defaultValue="true" style={{ height: 40 }} disabled={u.id === me.id}>
                  <option value="true">사용 승인</option>
                  <option value="false">사용 중지</option>
                </select>
              ) : (
                <input type="hidden" name="approved" value="true" />
              )}
            </div>
            {u.id !== me.id && <button className="btn sm" style={{ marginTop: 8, width: "100%" }}>{u.approved ? "변경 저장" : "승인하기"}</button>}
          </form>
        ))}
      </main>
    </>
  );
}
