"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Mail, Lock, Loader2, KeyRound, Building2, User } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";
import { checkInviteCode, isInviteRejected, normalizeInviteCode } from "@/lib/invite";


// ログイン（/login）と新規登録（/regist）で共通の画面。page="regist" のときは新規登録から始まり、「ログインはこちら」は /login へ移動する。
export default function AuthScreen({ page }: { page: "login" | "regist" }) {
  return (
    <Suspense fallback={null}>
      <AuthScreenInner page={page} />
    </Suspense>
  );
}

function AuthScreenInner({ page }: { page: "login" | "regist" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const [mode, setMode] = useState<"login" | "signup" | "forgot">(page === "regist" ? "signup" : "login");

  useEffect(() => {
    if (searchParams.get("mode") === "signup") {
      setMode("signup");
    }
  }, [searchParams]);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [orgName, setOrgName] = useState("");
  const [contactName, setContactName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  // 新規登録の確認メールを送ったあとは、入力内容を消して、案内だけを表示する
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      setLoading(false);
      if (error) {
        setError("再設定メールを送信できませんでした。しばらくしてからもう一度お試しください。");
        return;
      }
      setMessage(
        "パスワード再設定のメールを送信しました。メール内のリンクから、新しいパスワードを設定してください。\n＊このメールを送信した端末・ブラウザで、リンクを開いてください。\n＊届かない場合は、迷惑メールフォルダもご確認ください。"
      );
      return;
    }

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) {
        setError(
          error.message === "Invalid login credentials"
            ? "メールアドレスまたはパスワードが正しくありません。"
            : error.message
        );
        return;
      }
      router.push("/home");
      router.refresh();
    } else {
      const code = normalizeInviteCode(inviteCode);
      const check = await checkInviteCode(code);
      if (check !== "ok") {
        setLoading(false);
        setError(
          check === "invalid"
            ? "招待コードが正しくありません。"
            : "ただいま新規登録を受け付けられません。しばらくしてからもう一度お試しください。"
        );
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            organization_name: orgName.trim(),
            contact_name: contactName.trim(),
            // Supabase 側のフック（Before User Created）が、この値で招待コードを確かめる
            invite_code: code,
          },
        },
      });
      setLoading(false);
      if (error) {
        setError(isInviteRejected(error.message) ? "招待コードが正しくありません。" : error.message);
        return;
      }
      if (data.session) {
        // 登録と同時に、Driveにアカウントのフォルダを作る（失敗してもログインは続ける）
        await fetch("/api/account/init", { method: "POST" }).catch(() => {});
        router.push("/home");
        router.refresh();
      } else {
        setEmail("");
        setPassword("");
        setInviteCode("");
        setOrgName("");
        setContactName("");
        setShowPassword(false);
        setSent(true);
      }
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-2">
      <div className="flex flex-col items-center justify-center bg-gradient-to-b from-skyish to-mint px-6 py-10 text-center sm:px-10 md:min-h-screen md:py-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/rita-logo.png"
          alt="乳幼児防災AIアドバイザー"
          width={881}
          height={407}
          className="h-auto w-64 max-w-full sm:w-80 md:w-96"
        />
        <h2 className="mt-8 text-xl font-bold leading-relaxed text-ink sm:text-2xl md:mt-12">
          子どもを守りたい。
          <br />
          その想いを、毎日の実践へ。
        </h2>
        <p className="mt-5 max-w-md text-sm leading-relaxed text-ink md:text-base">
          <span className="block">保育者の防災の疑問や悩みに寄り添い、</span>
          <span className="block">学びと実践をサポートします。</span>
        </p>
        <div className="mt-8 w-full max-w-lg rounded-2xl bg-white/70 px-4 py-5 md:mt-10">
          <div className="inline-block rounded-full bg-coral px-6 py-2 text-2xl font-extrabold tracking-widest text-white shadow-md sm:text-3xl">
            社会実装検証版
          </div>
          <div className="mx-auto mt-4 max-w-[19.5em] space-y-3 text-left text-sm leading-[1.9] text-ink-soft sm:text-base">
            <p>
              <span className="inline-block">本サービスは、</span>
              <span className="inline-block">保育者を対象とした</span>
              <span className="inline-block">実証試験を行っています。</span>
            </p>
            <p>
              <span className="inline-block">現在は、</span>
              <span className="inline-block">実証試験にご参加いただく方のみ</span>
              <span className="inline-block">ご利用いただけます。</span>
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center p-8">
        {sent ? (
          <div className="w-full max-w-sm space-y-4 rounded-2xl bg-mint/60 p-6 text-base font-medium leading-relaxed text-emerald-800 sm:text-lg">
            <p>
              <span className="inline-block">確認メールを送信しました。</span>
              <span className="inline-block">メール内のリンクから</span>
              <span className="inline-block">ログインを完了してください。</span>
            </p>
            <p>
              <span className="inline-block">＊1時間以内に</span>
              <span className="inline-block">ご確認をお願いします</span>
              <span className="inline-block">（1時間を過ぎた場合は、</span>
              <span className="inline-block">再度ご登録をお願いします）</span>
            </p>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="w-full max-w-sm">
          <h1 className="text-2xl font-bold text-ink">
            {mode === "login" ? "ログイン" : mode === "signup" ? "新規登録" : "パスワードの再設定"}
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            {mode === "login"
              ? "アカウントにログインしてサービスをご利用ください。"
              : mode === "signup"
                ? "メールアドレスとパスワードでアカウントを作成します。"
                : "ご登録のメールアドレスに、再設定用のリンクを送ります。"}
          </p>

          {mode === "signup" && (
            <>
              <label className="mt-6 block text-xs font-medium text-ink-soft">招待コード</label>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-black/10 px-3 py-2.5">
                <KeyRound size={16} className="text-ink-soft" />
                <input
                  type="text"
                  required
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="招待コード"
                  className="w-full text-sm outline-none"
                />
              </div>

              <label className="mt-4 block text-xs font-medium text-ink-soft">組織名（施設名）</label>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-black/10 px-3 py-2.5">
                <Building2 size={16} className="text-ink-soft" />
                <input
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="〇〇保育園"
                  className="w-full text-sm outline-none"
                />
              </div>

              <label className="mt-4 block text-xs font-medium text-ink-soft">担当者名</label>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-black/10 px-3 py-2.5">
                <User size={16} className="text-ink-soft" />
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="山田 太郎"
                  className="w-full text-sm outline-none"
                />
              </div>
            </>
          )}

          <label className="mt-6 block text-xs font-medium text-ink-soft">メールアドレス</label>
          <div className="mt-1 flex items-center gap-2 rounded-xl border border-black/10 px-3 py-2.5">
            <Mail size={16} className="text-ink-soft" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full text-sm outline-none"
            />
          </div>

          {mode !== "forgot" && (
            <>
          <label className="mt-4 block text-xs font-medium text-ink-soft">パスワード</label>
          <div className="mt-1 flex items-center gap-2 rounded-xl border border-black/10 px-3 py-2.5">
            <Lock size={16} className="text-ink-soft" />
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full text-sm outline-none"
            />
            <button type="button" onClick={() => setShowPassword((s) => !s)}>
              {showPassword ? (
                <EyeOff size={16} className="text-ink-soft" />
              ) : (
                <Eye size={16} className="text-ink-soft" />
              )}
            </button>
          </div>

              {mode === "login" && (
                <div className="mt-2 text-right">
                  <button
                    type="button"
                    className="text-xs text-coral"
                    onClick={() => {
                      setMode("forgot");
                      setError(null);
                      setMessage(null);
                    }}
                  >
                    パスワードをお忘れの方
                  </button>
                </div>
              )}
            </>
          )}

          {error && <p className="mt-3 text-xs font-medium text-coral">{error}</p>}
          {message && <p className="mt-3 whitespace-pre-line text-xs font-medium text-emerald-600">{message}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-coral py-3 text-sm font-bold text-white hover:bg-coral-dark disabled:opacity-60"
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            {mode === "login" ? "ログイン" : mode === "signup" ? "アカウントを作成" : "再設定メールを送る"}
          </button>

          <p className="mt-6 text-center text-xs text-ink-soft">
            {mode === "login" ? (
              <>
                アカウントをお持ちでない方{" "}
                <button
                  type="button"
                  className="text-coral"
                  onClick={() => router.push("/regist")}
                >
                  新規登録はこちら
                </button>
              </>
            ) : mode === "forgot" ? (
              <>
                <button
                  type="button"
                  className="text-coral"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                    setMessage(null);
                  }}
                >
                  ログインに戻る
                </button>
              </>
            ) : (
              <>
                すでにアカウントをお持ちの方{" "}
                <button
                  type="button"
                  className="text-coral"
                  onClick={() => {
                    if (page === "regist") {
                      router.push("/login");
                      return;
                    }
                    setMode("login");
                    setError(null);
                    setMessage(null);
                  }}
                >
                  ログインはこちら
                </button>
              </>
            )}
          </p>
        </form>
        )}
      </div>
    </div>
  );
}
