"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="main">
      <div className="banner">⚠️ <div>처리 중 문제가 발생했습니다.<div className="sp">{error.message}</div></div></div>
      <button className="btn" onClick={reset}>다시 시도</button>
    </main>
  );
}
