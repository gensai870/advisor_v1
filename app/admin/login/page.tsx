"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase-browser";

// 管理者専用のログイン画面。会員用の画面とは、見た目を変えている（新規登録はない）。
export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) {
        setError("メールアドレスまたはパスワードが正しくありません。");
        return;
      }
      const res = await fetch("/api/admin/me", { cache: "no-store" });
      const j = (await res.json().catch(() => ({ admin: false }))) as { admin?: boolean };
      if (!j.admin) {
        await supabase.auth.signOut();
        setError("このアカウントには、管理者の権限がありません。");
        return;
      }
      router.push("/admin/members");
      router.refresh();
    } catch {
      setError("ログインできませんでした。しばらくしてからお試しください。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <span className="inline-block rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-bold tracking-widest text-white">
            ADMIN
          </span>
          <h1 className="mt-3 text-xl font-bold text-slate-900">管理者ログイン</h1>
          <p className="mt-1 text-xs text-slate-500">管理者専用の画面です。会員の方は、こちらではログインできません。</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <label className="block text-xs font-medium text-slate-600">
            メールアドレス
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600">
            パスワード
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
            />
          </label>
          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-60"
          >
            {busy ? "確認しています…" : "管理者としてログイン"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          会員の方は <Link href="/login" className="underline">会員ログインはこちら</Link>
        </p>
      </div>
    </main>
  );
}
