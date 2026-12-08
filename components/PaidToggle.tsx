"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// 管理者用：会員の「決済済み／未決済」を切り替えるボタン
export default function PaidToggle({ id, paid }: { id: string; paid: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function toggle() {
    const next = !paid;
    if (!window.confirm(next ? "この会員を「決済済み」にします。よろしいですか。" : "この会員を「未決済」に戻します。よろしいですか。")) return;
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch("/api/admin/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, paid: next }),
      });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className={paid ? "font-bold text-emerald-700" : "text-slate-500"}>{paid ? "決済済" : "未決済"}</span>
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        className="rounded border border-slate-300 px-2 py-0.5 text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-60"
      >
        {busy ? "…" : "変更"}
      </button>
      {failed && <span className="text-xs text-red-600">失敗</span>}
    </span>
  );
}
