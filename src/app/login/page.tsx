import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { KakaoIcon } from "@/components/ui";

const ERR: Record<string, string> = {
  state: "로그인 요청이 만료되었습니다. 다시 시도해 주세요.",
  kakao: "카카오 로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentUser()) redirect("/machines");
  const { error } = await searchParams;
  const dev = process.env.DEV_LOGIN === "true";
  const devUsers = dev ? await db.user.findMany({ orderBy: { createdAt: "asc" }, take: 20 }) : [];

  return (
    <main className="login">
      <img className="logo d" src="/logo.png" alt="(주)대륙기계 TAELUEG MACHINERY" />
      <img className="logo w" src="/logo-white.png" alt="(주)대륙기계 TAELUEG MACHINERY" />
      <h1>
        중고 장비
        <br />
        수리관리
      </h1>
      <p style={{ color: "var(--mute)", margin: "0 0 24px" }}>중고 장비 입고부터 수리 완료까지</p>
      {error && <p className="err">{ERR[error] ?? "로그인 오류"}</p>}
      <a className="kakao" href="/api/auth/kakao">
        <KakaoIcon />
        카카오 로그인
      </a>
      <p className="note" style={{ textAlign: "center", marginTop: 12 }}>
        아이디·비밀번호 없이 카카오톡으로 로그인합니다. 처음 로그인하면 이름·전화번호·직책을 입력하고, 사무실 승인 후 사용할 수 있습니다.
      </p>

      {dev && (
        <details className="box" style={{ marginTop: 24 }}>
          <summary style={{ cursor: "pointer", fontWeight: 700 }}>개발용 로그인 (DEV_LOGIN)</summary>
          <form method="post" action="/api/auth/dev" style={{ marginTop: 10 }}>
            <select className="in" name="userId" defaultValue="">
              <option value="">새 사용자 만들기 ↓</option>
              {devUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} {u.position ? `· ${u.position}` : ""} {u.approved ? "" : "(미승인)"}
                </option>
              ))}
            </select>
            <input className="in" name="name" placeholder="새 사용자 이름" style={{ marginTop: 8 }} />
            <button className="btn" style={{ marginTop: 8 }}>개발용 로그인</button>
          </form>
        </details>
      )}

      <p className="note" style={{ marginTop: 32, lineHeight: 1.6 }}>
        주식회사 대륙기계 · 경북 의성군 봉양면 농공마전길 32-11
        <br />
        전화 054-834-5385
      </p>
    </main>
  );
}
