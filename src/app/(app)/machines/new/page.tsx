import { createMachine } from "@/app/actions";
import MachineForm from "@/components/MachineForm";
import { Bar } from "@/components/ui";

export default function NewMachine() {
  return (
    <>
      <Bar title="입고 등록" back="/machines" />
      <main className="main">
        <MachineForm action={createMachine} submitLabel="등록하기" />
        <p className="note" style={{ textAlign: "center" }}>등록 후 장비 화면에서 수리 전 사진을 찍을 수 있습니다</p>
      </main>
    </>
  );
}
