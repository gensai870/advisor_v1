"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// 管理者用：会員アカウントを削除するボタン（元に戻せない）
export default function DeleteMemberButton({ id, label }: { id: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  async function remove() {
    if (
      !window.confirm(
        `「${label}」のアカウントを削除します。\nログイン情報と、データ管理の登録内容が消え、元に戻せません。\n本当に削除しますか。`
      )
    )
      return;
    setBusy(true);
    setFailed(null);
    try {
      const res = await fetch("/api/admin/delete-member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const j = (await res.json().catch(() => ({}))) as { reason?: string };
      if (!res.ok) {
        setFailed(j.reason === "admin" || j.reason === "self" ? "管理者は削除できません" : "失敗");
        return;
      }
      router.refresh();
    } catch {
      setFailed("失敗");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <button
        type="button"
        onClick={remove}
        disabled={busy}
        className="rounded border border-red-300 px-2 py-0.5 text-xs text-red-700 hover:bg-red-50 disabled:opacity-60"
      >
        {busy ? "…" : "アカウント削除"}
      </button>
      {failed && <span className="text-xs text-red-600">{failed}</span>}
    </span>
  );
}
