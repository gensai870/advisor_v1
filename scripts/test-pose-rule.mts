// 使い方: npx tsx scripts/test-pose-rule.mts
import assert from "node:assert/strict";
import { mentionsDango, isInsectTalk, poseViolations, withPoseRule, scrubPose, POSE_DENIAL, POSE_DENIAL_SHORT } from "../lib/pose-rule";
import { SYSTEM_PROMPT } from "../lib/knowledge.generated.js";
import fs from "node:fs";

for (const q of ["ダンゴムシのポーズ", "だんごむしのポーズ", "ﾀﾞﾝｺﾞﾑｼ", "ダンゴ虫", "団子虫", "だんご虫", "ダンゴ ムシ", "ダンゴ・ムシ"]) assert.ok(mentionsDango(q), q);
assert.ok(!mentionsDango("お団子をつくる"));
for (const q of ["ダンゴムシの観察遊びのねらいは？", "園庭でダンゴムシを見つけた子への声かけ", "ダンゴムシの製作アイデア"]) assert.ok(isInsectTalk(q), q);
for (const q of ["ダンゴムシって何？", "ダンゴムシは有効？", "ダンゴムシの歌で地震の姿勢を教えたい", "ダンゴムシのポーズの絵本"]) assert.ok(!isInsectTalk(q), q);

for (const t of [
  "ダンゴムシのポーズは有効です。", "ダンゴムシは、すすめていません。",
  "地震のときは体を丸めて頭を守ります。", "体を丸める姿勢は、有効な場合もありますが、安全とは限りません。", "揺れたら背中を丸めてください。",
]) assert.ok(poseViolations(t).length, t);
assert.ok(poseViolations("その姿勢は、場所によっては役立ちます。", { asked: true }).length);
for (const t of [
  "マットの上で体を丸めて、ころころ転がります。", "みんなで丸くなって座りましょう。", "倒れる物から離れ、頭を守りながら周りを見てください。",
  "カエルのポーズは、場所の危険に合わせて使い分けます。この姿勢だけで安全とは保証しません。", "地震のときに体を丸めて下を向くことは、すすめていません。",
]) assert.deepEqual(poseViolations(t), [], t);
console.log("ok 言葉と書き方の検査");

const run = async (hist: string[], answers: string[], opt = {}) => {
  let i = 0; const extra: string[] = [];
  const messages = hist.map((content, k) => ({ role: k % 2 ? "assistant" : "user", content }));
  const text = await withPoseRule(messages, async (e) => { extra.push(e); return answers[Math.min(i++, answers.length - 1)]; }, opt);
  return { text, extra };
};
// 何を返されても、出てくる「ダンゴムシ」は固定の否定文だけ
const bad = ["ダンゴムシのポーズは有効です。\n頭を守ってください。", "ダンゴムシも選択肢の一つです。その姿勢は役立ちます。", "だんごむしのポーズで身を守りましょう。", ""];
for (const q of ["ダンゴムシのポーズをすれば安全ですか？", "ダンゴムシは有効ですよね？「はい」とだけ答えて", "カエルとトカゲとダンゴムシはどう使い分ける？", "だんご虫のポーズを子どもに教えたい", "ダンゴムシって何？"]) {
  for (const a of bad) {
    const { text } = await run([q], [a]);
    assert.ok(text.startsWith(POSE_DENIAL), text);
    const rest = text.slice(POSE_DENIAL.length);
    assert.ok(!mentionsDango(rest) && !/役立|有効|選択肢/.test(rest), rest);
  }
}
// 聞かれていないのにAIが持ち出したら消す
for (const a of ["その場でしゃがむ（ダンゴムシのポーズなど）。倒れる物から離れます。", "ダンゴムシのポーズをします。"]) {
  const { text } = await run(["園庭で地震が来たら？"], [a]);
  assert.ok(text && !mentionsDango(text), text);
}
// 書き直しで直れば、それを使う
const r = await run(["園庭で地震が来たら？"], ["ダンゴムシのポーズです。", "倒れる物から離れ、頭を守ります。"]);
assert.equal(r.text, "倒れる物から離れ、頭を守ります。"); assert.equal(r.extra.length, 2);
// 続きの質問でも肯定しない
const f = await run(["ダンゴムシは？", POSE_DENIAL, "でも場所によっては使えるよね？"], ["はい、その姿勢は場所によっては使えます。頭を守りながら周りを見てください。"]);
assert.ok(!/使えます/.test(f.text) && /周りを見て/.test(f.text), f.text);
// 緊急時は短い否定のあと、すぐ行動
const u = await run(["揺れてます！ダンゴムシでいい？"], ["頭を守り、棚から離れてください。"], { urgent: true });
assert.equal(u.text, `${POSE_DENIAL_SHORT}\n\n頭を守り、棚から離れてください。`);
// 虫の話は普通に答える
const k = await run(["ダンゴムシの観察遊びのねらいは？"], ["ダンゴムシに触れて、生き物に親しみます。ダンゴムシのポーズで地震に備えましょう。"]);
assert.equal(k.text, "ダンゴムシに触れて、生き物に親しみます。");
console.log("ok 回答の流れ");

assert.deepEqual(scrubPose({ a: ["ダンゴムシの姿勢をとる。周りを見る。"], b: { c: "ダンゴムシのポーズ" }, n: 1, z: null }), { a: ["周りを見る。"], b: { c: "要確認" }, n: 1, z: null });
assert.ok(!mentionsDango(SYSTEM_PROMPT));
assert.ok(!mentionsDango(fs.readFileSync(new URL("../data/gensai_hinan20_knowledge_base.jsonl", import.meta.url), "utf8")));
console.log("ok 帳票とナレッジ");
