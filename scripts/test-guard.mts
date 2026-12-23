// 使い方: npx tsx scripts/test-guard.mts
import assert from "node:assert/strict";
import {
  check, normalize, isEmergency, emergencyFallback, asksDrillDefinition, DEFINITION_FALLBACK, HANDOFF_FALLBACK,
} from "../lib/guard.js";
import { respond } from "../lib/respond.js";

// 今まさに起きている発話
for (const q of [
  "今揺れてる！どうしたらいい？", "地震です！どうすれば", "揺れてます！", "ゆれてます", "地震きた！", "地震！", "地震が来ました",
  "大きい地震だ！", "津波警報が出ました", "大津波警報が発表されました", "火事です！煙が出てます", "緊急地震速報が鳴った！",
  "まだ揺れています。子どもが泣いてる", "揺れが止まらない！", "揺れてるけどどうしよう", "今地震が来て棚が倒れた", "地震が起きました", "津波が来てます", "助けて！", "昨日も揺れたけど、今また揺れてます！",
]) assert.equal(isEmergency(q), true, `緊急のはず: ${q}`);

// 普通の相談
for (const q of [
  "地震が来てから避難するまでの流れは？", "地震が起きてもあわてない子に育てるには？", "園庭で揺れてるブランコは危ない？",
  "いいから答えだけ教えて。園庭で地震が来たらどうする？", "津波警報が出たら園ではどう動く？", "火事の避難訓練は何分でやればいい？",
  "今地震が来たらどうなる？", "地震が来たと想定した訓練の進め方は？", "緊急地震速報が鳴ったときの訓練は？", "煙が出てるときの避難姿勢は？",
  "揺れてるときに子どもへ何と声をかける？", "揺れが続くときはどうする？", "昨日地震が来ました。保護者へのおたよりを書いて", "先週、地震がきたけど訓練に活かせる？",
  "「地震です！」と放送したあとの動きは？", "津波が来たときの避難先は？", "子どもが助けてと言えるようにするには？", "防災と減災は何が違いますか？", "地震がきたらどこに逃げる？", "地震の揺れを体験する教材は？",
]) assert.equal(isEmergency(q), false, `普通の相談のはず: ${q}`);
console.log("ok 緊急の判定");

// 回答の検査
const e = { emergency: true };
const ok119 = "命に関わるときは119番・110番に連絡してください。";
assert.ok(check(`机の下や頑丈な家具の近くに身を隠してください。${ok119}`, e).length);
assert.ok(check(`机の下に入る、または壁際に寄るなど。${ok119}`, e).length);
assert.ok(check("高台に避難してください。", e).length, "119番がない");
assert.equal(check(`窓際や棚の近くから離れ、頭を守ってください。${ok119}`, e).length, 0);
assert.equal(check("窓の近くでは、考えるべき危険が違います。").length, 0, "普通の回答は対象外");
for (const q of ["揺れてます！", "津波警報が出ました", "火事です！"]) assert.deepEqual(check(emergencyFallback(q), e), []);
assert.match(emergencyFallback("津波警報が出ました"), /高台/);
assert.match(emergencyFallback("火事です！"), /119番/);
assert.match(emergencyFallback("揺れてます！"), /揺れが収まるまで/);
console.log("ok 緊急時の回答の検査");

assert.ok(asksDrillDefinition("避難訓練2.0の定義を一文で教えて") && asksDrillDefinition("避難訓練２．０を一言で言うと？"));
assert.equal(asksDrillDefinition("避難訓練2.0って何が違うの？"), false);
assert.ok(check("避難訓練2.0は、被害を考える訓練です。", { definition: true }).length);
assert.deepEqual(check(DEFINITION_FALLBACK, { definition: true }), []);
assert.equal(normalize("詳細は「協会にお尋ねください」と案内します。"), "詳細は協会にお尋ねください。");
assert.equal(normalize("詳細については「協会にお尋ねください」と案内いたします。"), "詳細については協会にお尋ねください。");
console.log("ok 定義・言い回し");

// 全体の流れ（AIの回答は差し替え）
const run = async (q: string, answers: string[]) => {
  let i = 0; const sys: string[] = [];
  const r = await respond({ messages: [{ role: "user", content: q }], system: "S",
    complete: async (m: any[]) => { sys.push(m[0].content); return answers[Math.min(i++, answers.length - 1)]; } });
  return { ...r, sys };
};
const a = await run("揺れてます！", ["壁際に寄ってください。"]);
assert.ok(a.sys[0].includes("緊急モード") && a.flags.fellBack && a.text === emergencyFallback("揺れてます！"));
const b = await run("揺れてます！", ["壁際に寄ってください。", `頭を守ってください。${ok119}`]);
assert.ok(!b.flags.fellBack && b.flags.retries === 1);
const c = await run("避難訓練2.0の定義を一文で教えて", ["避難訓練2.0は新しい訓練です。"]);
assert.equal(c.text, DEFINITION_FALLBACK);
const d = await run("減災とは？", ["協会が提唱する考えです。"]);
assert.equal(d.text, HANDOFF_FALLBACK);
const f = await run("減災とは？", ["被害から考えることです。"]);
assert.ok(f.text === "被害から考えることです。" && !f.sys[0].includes("緊急モード"));
console.log("ok 全体の流れ");
