// OpenAI へのチャージ（プリペイド）の記録。OpenAI にはチャージ額・残高を取得する公式APIがないため、手で追記する。
// usd は「クレジットとして入った額」（請求額から手数料を除いた額）。追加でチャージしたら、1行足す。
export const OPENAI_CHARGES: { date: string; usd: number; note?: string }[] = [
  { date: "2026-09-20", usd: 5.0, note: "請求額 $5.50（手数料込み）" },
];
