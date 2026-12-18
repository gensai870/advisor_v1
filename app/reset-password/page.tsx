"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

// パスワード再設定メールのリンクから来た人が、新しいパスワードを設定する画面
export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = createClient();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("パスワードが一致しません。");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setError("パスワードを変更できませんでした。リンクの有効期限が切れている可能性があります。もう一度、再設定メールを送ってください。");
      return;
    }
    router.push("/home");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-8">
      <form onSubmit={handleSubmit} className="w-full max-w-sm">
        <h1 className="text-2xl font-bold text-ink">新しいパスワードの設定</h1>
        <p className="mt-1 text-sm text-ink-soft">6文字以上で、新しいパスワードを入力してください。</p>

        <label className="mt-6 block text-xs font-medium text-ink-soft">新しいパスワード</label>
        <div className="mt-1 flex items-center gap-2 rounded-xl border border-black/10 px-3 py-2.5">
          <Lock size={16} className="text-ink-soft" />
          <input
            type={show ? "text" : "password"}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full text-base outline-none sm:text-sm"
          />
          <button type="button" onClick={() => setShow((s) => !s)} aria-label="パスワードを表示">
            {show ? <EyeOff size={16} className="text-ink-soft" /> : <Eye size={16} className="text-ink-soft" />}
          </button>
        </div>

        <label className="mt-4 block text-xs font-medium text-ink-soft">新しいパスワード（確認）</label>
        <div className="mt-1 flex items-center gap-2 rounded-xl border border-black/10 px-3 py-2.5">
          <Lock size={16} className="text-ink-soft" />
          <input
            type={show ? "text" : "password"}
            required
            minLength={6}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full text-base outline-none sm:text-sm"
          />
        </div>

        {error && <p className="mt-3 text-xs font-medium text-coral">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-coral py-3 text-sm font-bold text-white hover:bg-coral-dark disabled:opacity-60"
        >
          {loading && <Loader2 size={16} className="animate-spin" />}
          パスワードを変更する
        </button>
      </form>
    </div>
  );
}
