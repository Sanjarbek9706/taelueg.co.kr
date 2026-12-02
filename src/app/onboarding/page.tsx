import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import ProfileForm from "@/components/ProfileForm";
import { Bar, KakaoIcon } from "@/components/ui";

export default async function Onboarding() {
  const me = await currentUser();
  if (!me) redirect("/login");
  if (me.position && me.phone) redirect(me.approved ? "/machines" : "/pending");
  return (
    <div className="shell">
      <Bar title="처음 오셨네요" />
      <main className="main">
        <div className="box" style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <span style={{ background: "#fee500", borderRadius: 8, width: 32, height: 32, display: "grid", placeItems: "center", flex: "none" }}>
            <KakaoIcon />
          </span>
          <div style={{ fontSize: 15 }}>카카오 로그인 완료. 이름을 확인하고 전화번호와 직책을 입력해 주세요.</div>
        </div>
        <ProfileForm name={me.name} phone={me.phone ?? ""} position="" submitLabel="시작하기" fromKakao={!!me.kakaoId} />
        <p className="note" style={{ textAlign: "center" }}>사무실에서 확인 후 사용할 수 있습니다</p>
      </main>
    </div>
  );
}
