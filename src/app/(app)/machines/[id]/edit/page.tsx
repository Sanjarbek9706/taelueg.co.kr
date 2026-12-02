import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { deleteMachine, updateMachine } from "@/app/actions";
import MachineForm from "@/components/MachineForm";
import { Bar } from "@/components/ui";

export default async function EditMachine({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  const m = await db.machine.findUnique({ where: { id } });
  if (!m) notFound();
  return (
    <>
      <Bar title={`${m.model} #${m.number} 수정`} back={`/machines/${id}`} />
      <main className="main">
        <MachineForm action={updateMachine} m={m} submitLabel="저장" />
        {me.role === "OFFICE" && (
          <form action={deleteMachine} className="box" style={{ marginTop: 24 }}>
            <input type="hidden" name="machineId" value={m.id} />
            <h2>장비 삭제</h2>
            <p className="sp">사진과 수리 기록이 모두 삭제되며 되돌릴 수 없습니다. 아래에 &quot;삭제&quot;라고 입력하세요.</p>
            <input className="in" name="confirm" placeholder="삭제" required />
            <button className="btn red" style={{ marginTop: 8 }}>영구 삭제</button>
          </form>
        )}
      </main>
    </>
  );
}
