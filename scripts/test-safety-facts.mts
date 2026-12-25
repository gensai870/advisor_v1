// 使い方: npx tsx scripts/test-safety-facts.mts
import assert from "node:assert/strict";
import fs from "node:fs";
import { CHILD_SAFETY_RULE, DRILL_COUNT_RULE, fixEndorsement } from "../lib/safety-facts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
assert.ok(/毎月1回/.test(DRILL_COUNT_RULE) && /保育所以外は施設の種類で決まりが違う/.test(DRILL_COUNT_RULE) && /消防署/.test(DRILL_COUNT_RULE));
assert.ok(/仰向けに直す/.test(CHILD_SAFETY_RULE) && /5歳以下/.test(CHILD_SAFETY_RULE));
for (const p of ["app/api/chat/route.ts", "app/api/chat-general/route.ts", "app/api/consult/route.ts"]) assert.ok(/DRILL_COUNT_RULE[,}` \]]/.test(read(p).split("import ").pop()!), p);
for (const p of ["app/api/chat/route.ts", "data/gensai_hinan20_knowledge_base.jsonl"]) assert.ok(!/回数・頻度に全国一律|毎月全体訓練をする必要はありません|回数・頻度について、参考情報には全国一律/.test(read(p)), p);

const tag = "（減災教育普及協会推奨）";
const a6 = "上記の具体的な対応は一般論であり、協会の個別の手順として確認されたものではありません。";
assert.equal(fixEndorsement(a6 + tag), a6);
assert.equal(fixEndorsement(`一般論であり、協会の見解ではありません。\n${tag}`), "一般論であり、協会の見解ではありません。");
assert.equal(fixEndorsement("①で整理した被害から決めます。" + tag), "①で整理した被害から決めます。" + tag);
console.log("ok 安全の決まりと推奨の表示");
