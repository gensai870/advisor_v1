import { createClient } from "@/lib/supabase-server";
import PaidToggle from "@/components/PaidToggle";
import DeleteMemberButton from "@/components/DeleteMemberButton";
import { fetchMembers, isAdminEmail, NO_SERVICE_KEY, type MemberSummary } from "@/lib/members";

export const dynamic = "force-dynamic";

function fmt(iso: string) {
  const d = new Date(iso);
  const j = new Date(d.getTime() + 9 * 60 * 60 * 1000); // 日本時間
  return `${j.getUTCFullYear()}.${String(j.getUTCMonth() + 1).padStart(2, "0")}.${String(j.getUTCDate()).padStart(2, "0")}`;
}

function fmtTime(iso: string | null) {
  if (!iso) return "—";
  const j = new Date(new Date(iso).getTime() + 9 * 60 * 60 * 1000); // 日本時間
  const p2 = (n: number) => String(n).padStart(2, "0");
  return `${fmt(iso)} ${p2(j.getUTCHours())}:${p2(j.getUTCMinutes())}`;
}

export default async function AdminMembersPage() {
  // ログインは middleware.ts で必須。ここでは管理者かどうかを確認する。
  const { data } = await createClient().auth.getUser();
  if (!isAdminEmail(data.user?.email)) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="rounded-2xl bg-white p-6 text-sm text-slate-800 shadow-sm">
          このページを表示する権限がありません。管理者のアカウントで、ログインし直してください（右上の「ログアウト」から、管理者ログイン画面へ戻れます）。
        </p>
      </div>
    );
  }

  let summary: MemberSummary | null = null;
  let error: string | null = null;
  try {
    summary = await fetchMembers();
  } catch (e: any) {
    console.error("[admin/members]", e?.message ?? "error");
    error =
      e?.message === NO_SERVICE_KEY
        ? "会員数を数えるための設定（SUPABASE_SERVICE_ROLE_KEY）が、まだ入っていません。"
        : "会員数を取得できませんでした。しばらくしてからもう一度お試しください。";
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <h1 className="text-xl font-bold text-slate-900">会員数（管理者用）</h1>
      {error && <p className="rounded-2xl bg-white p-6 text-sm text-slate-900 shadow-sm">{error}</p>}
      {summary && (
        <>
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="text-xs font-semibold text-slate-500">登録数</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">{summary.total}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="text-xs font-semibold text-slate-500">メール確認済み</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">{summary.confirmed}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="text-xs font-semibold text-slate-500">決済済み</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">{summary.paid}</p>
            </div>
          </div>
          <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow-sm">
            <table className="w-full text-left text-sm text-slate-900">
              <thead>
                <tr className="text-xs text-slate-500">
                  <th className="p-2">園名</th>
                  <th className="p-2">メールアドレス</th>
                  <th className="p-2">担当者</th>
                  <th className="p-2">登録日</th>
                  <th className="p-2">最終ログイン</th>
                  <th className="p-2">決済</th>
                  <th className="p-2">メール確認</th>
                  <th className="p-2">操作</th>
                </tr>
              </thead>
              <tbody>
                {summary.members.map((m, i) => (
                  <tr key={i} className="border-t border-slate-100">
                    <td className="p-2">{m.orgName}</td>
                    <td className="p-2 break-all">{m.email ?? "—"}</td>
                    <td className="p-2">{m.contactName ?? "—"}</td>
                    <td className="p-2 whitespace-nowrap">{fmt(m.createdAt)}</td>
                    <td className="p-2 whitespace-nowrap">{fmtTime(m.lastSignInAt)}</td>
                    <td className="p-2"><PaidToggle id={m.id} paid={m.paid} /></td>
                    <td className="p-2">{m.confirmed ? "済" : "未"}</td>
                    <td className="p-2">
                      {isAdminEmail(m.email) ? <span className="text-xs text-slate-400">管理者</span> : <DeleteMemberButton id={m.id} label={m.orgName || m.email || "この会員"} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">メールアドレス・担当者名を含む個人情報です。管理者以外には見せないでください。</p>
          <p className="text-xs text-slate-500">最終ログインは、パスワードなどでログインした最後の日時です（ログインしたまま使い続けている間は、更新されません）。</p>
        </>
      )}
    </div>
  );
}
