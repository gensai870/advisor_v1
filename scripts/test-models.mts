import assert from "node:assert/strict";
import { resolveModel, DEFAULT_MODEL } from "../lib/models.ts";
import { chatCreate } from "../lib/openai-chat.ts";

assert.equal(resolveModel("gpt-6-luna"), "gpt-6-luna");
assert.equal(resolveModel("evil-model"), DEFAULT_MODEL, "許可外は標準に戻す");
assert.equal(resolveModel("gpt-5.5-pro"), "gpt-5.5-pro");
assert.equal(resolveModel("gpt-6.2-sol"), DEFAULT_MODEL, "6系はlunaのみ");

const calls: any[] = [];
const fake: any = { chat: { completions: { create: async (p: any) => {
  calls.push(p);
  if ("temperature" in p) throw Object.assign(new Error("Unsupported value: 'temperature'"), { status: 400 });
  return { choices: [{ message: { content: "ok" } }] };
} } } };
const r: any = await chatCreate(fake, { model: "gpt-6-luna", temperature: 0.2, max_tokens: 10, messages: [] });
assert.equal(r.choices[0].message.content, "ok");
assert.equal(calls.length, 2);
assert.ok(!("temperature" in calls[1]) && calls[1].max_completion_tokens === 10, "再試行は指定を外す");
console.log("ok モデル選択・再試行");
