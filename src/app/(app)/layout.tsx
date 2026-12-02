import Nav from "@/components/Nav";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  const [waiting, unread] = await Promise.all([
    db.machine.count({ where: { status: "AWAITING_APPROVAL" } }),
    db.notice.count({ where: { userId: me.id, readAt: null } }),
  ]);
  return (
    <div className="shell">
      {children}
      <Nav waiting={waiting} unread={unread} />
    </div>
  );
}
