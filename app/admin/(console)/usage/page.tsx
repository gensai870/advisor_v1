import { createClient } from "@/lib/supabase-server";
import { isAdminEmail } from "@/lib/members";
import { fetchDailyCostsUSD, type DailyCost } from "@/lib/openai-usage";
import { OPENAI_CHARGES } from "@/lib/openai-charges";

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
  // 残額 = チャージ合計 − 最初のチャージ日以降の利用額（チャージの記録は lib/openai-charges.ts）
  const charges = OPENAI_CHARGES;
  const chargeTotal = charges.reduce((a, c) => a + c.usd, 0);
  const firstChargeDate = charges.map((c) => c.date).sort()[0];

  let days: DailyCost[] = [];
  let error: string | null = null;
  if (!adminKey) {
    error = "OpenAIの利用額を取得するための設定（OPENAI_ADMIN_API_KEY）が、まだ入っていません。";
  } else {
    try {
      const now = new Date();
      const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) / 1000;
      const from = firstChargeDate ? Math.min(monthStart, Date.parse(`${firstChargeDate}T00:00:00Z`) / 1000) : monthStart;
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
  const usedTotal = firstChargeDate ? sum((d) => d.date >= firstChargeDate) : 0;
  const remaining = charges.length > 0 ? chargeTotal - usedTotal : null;
  const recent = days.filter((d) => d.date.startsWith(monthPrefix)).slice().reverse();

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-xl font-bold text-slate-900">OpenAI 利用額（管理者用）</h1>
      {error && <p className="rounded-2xl bg-white p-6 text-sm text-slate-900 shadow-sm">{error}</p>}
      {!error && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="text-xs font-semibold text-slate-500">チャージ合計</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">{usd(chargeTotal)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="text-xs font-semibold text-slate-500">利用額（累計）</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">{usd(usedTotal)}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6">
              <p className="text-xs font-semibold text-emerald-800">残額</p>
              <p className="mt-1 text-3xl font-bold text-emerald-900">{remaining === null ? "—" : usd(remaining)}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold text-slate-500">今月の利用額</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{usd(monthTotal)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold text-slate-500">今日の利用額（UTC）</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{usd(todayTotal)}</p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-slate-500">
            OpenAIは、残高を取得するAPIを公開していません。残額は「チャージ合計 − 最初のチャージ日（{firstChargeDate ?? "未登録"}）以降の利用額」で計算した目安です。
            チャージの記録：{charges.map((c) => `${c.date} ${usd(c.usd)}`).join("、")}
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
