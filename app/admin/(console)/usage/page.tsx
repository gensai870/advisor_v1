import { createClient } from "@/lib/supabase-server";
import { isAdminEmail } from "@/lib/members";
import { fetchDailyCostsUSD, type DailyCost } from "@/lib/openai-usage";

export const dynamic = "force-dynamic";

const usd = (n: number) => `$${n.toFixed(2)}`;

export default async function AdminUsagePage() {
  const { data } = await createClient().auth.getUser();
  if (!isAdminEmail(data.user?.email)) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="rounded-2xl bg-white p-6 text-sm text-slate-800 shadow-sm">このページを表示する権限がありません。</p>
      </div>
    );
  }

  const adminKey = process.env.OPENAI_ADMIN_API_KEY;
  // 残高の目安：OpenAIの画面で見た残高(OPENAI_BALANCE_BASE_USD)から、その日(OPENAI_BALANCE_AS_OF=YYYY-MM-DD)以降の利用額を引く
  const base = Number(process.env.OPENAI_BALANCE_BASE_USD);
  const asOf = process.env.OPENAI_BALANCE_AS_OF;
  const asOfOk = Number.isFinite(base) && !!asOf && /^\d{4}-\d{2}-\d{2}$/.test(asOf);

  let days: DailyCost[] = [];
  let error: string | null = null;
  if (!adminKey) {
    error = "OpenAIの利用額を取得するための設定（OPENAI_ADMIN_API_KEY）が、まだ入っていません。";
  } else {
    try {
      const now = new Date();
      const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) / 1000;
      const from = asOfOk ? Math.min(monthStart, Date.parse(`${asOf}T00:00:00Z`) / 1000) : monthStart;
      days = await fetchDailyCostsUSD(adminKey, from);
    } catch (e: any) {
      console.error("[admin/usage]", e?.message ?? "error");
      error = "OpenAIの利用額を取得できませんでした。管理者キー（Admin key）か、しばらくしてからもう一度お試しください。";
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const monthPrefix = today.slice(0, 7);
  const sum = (f: (d: DailyCost) => boolean) => days.filter(f).reduce((a, d) => a + d.usd, 0);
  const monthTotal = sum((d) => d.date.startsWith(monthPrefix));
  const todayTotal = sum((d) => d.date === today);
  const sinceAsOf = asOfOk ? sum((d) => d.date >= (asOf as string)) : 0;
  const remaining = asOfOk ? base - sinceAsOf : null;
  const recent = days.filter((d) => d.date.startsWith(monthPrefix)).slice().reverse();

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-xl font-bold text-slate-900">OpenAI 利用額（管理者用）</h1>
      {error && <p className="rounded-2xl bg-white p-6 text-sm text-slate-900 shadow-sm">{error}</p>}
      {!error && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="text-xs font-semibold text-slate-500">今月の利用額</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">{usd(monthTotal)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="text-xs font-semibold text-slate-500">今日の利用額（UTC）</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">{usd(todayTotal)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="text-xs font-semibold text-slate-500">残高の目安</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">{remaining === null ? "—" : usd(remaining)}</p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-slate-500">
            OpenAIは、残高そのものを取得するAPIを公開していません。残高の目安は、「OpenAIの画面で確認した残高」から「その日以降の利用額」を引いて計算します。
            {asOfOk
              ? `（基準：${asOf} 時点の残高 ${usd(base)}、それ以降の利用額 ${usd(sinceAsOf)}）`
              : "表示するには、Vercelの環境変数に OPENAI_BALANCE_BASE_USD（確認した残高・ドル）と OPENAI_BALANCE_AS_OF（その日付・例 2026-12-20）を入れて、再デプロイしてください。"}
          </p>
          <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow-sm">
            <table className="w-full text-left text-sm text-slate-900">
              <thead>
                <tr className="text-xs text-slate-500">
                  <th className="p-2">日付（UTC）</th>
                  <th className="p-2">利用額</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((d) => (
                  <tr key={d.date} className="border-t border-slate-100">
                    <td className="p-2">{d.date}</td>
                    <td className="p-2">{usd(d.usd)}</td>
                  </tr>
                ))}
                {recent.length === 0 && (
                  <tr>
                    <td className="p-2 text-slate-500" colSpan={2}>今月の利用はまだありません。</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">金額は、OpenAIのCosts APIの値です。反映まで数時間の遅れがあることがあります。</p>
        </>
      )}
    </div>
  );
}
