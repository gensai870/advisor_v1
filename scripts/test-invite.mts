// 使い方: npx tsx scripts/test-invite.mts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as mod from "../lib/invite.ts";

const m: any = (mod as any).default && typeof (mod as any).default === "object" ? (mod as any).default : mod;
const { normalizeInviteCode, isInviteRejected, checkInviteCode } = m;

assert.equal(normalizeInviteCode("  abc  "), "abc");
assert.equal(normalizeInviteCode(undefined), "");
assert.equal(normalizeInviteCode(123), "");
console.log("ok 入力の整形");

assert.equal(isInviteRejected("invalid_invite_code"), true);
assert.equal(isInviteRejected("Hook error: invalid_invite_code"), true);
assert.equal(isInviteRejected("User already registered"), false);
assert.equal(isInviteRejected(undefined), false);
console.log("ok フックの拒否の判定");

const fake = (status: number, body: unknown) =>
  (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
assert.equal(await checkInviteCode("x", fake(200, { ok: true })), "ok");
assert.equal(await checkInviteCode("x", fake(200, { ok: false })), "invalid");
assert.equal(await checkInviteCode("x", fake(503, { ok: false })), "unavailable");
assert.equal(await checkInviteCode("x", (async () => { throw new Error("net"); }) as unknown as typeof fetch), "unavailable");
console.log("ok サーバー確認の結果");

// 画面のコードに招待コードの値を書かない
const screen = readFileSync(new URL("../components/AuthScreen.tsx", import.meta.url), "utf8");
assert.ok(!/INVITE_CODE\s*=/.test(screen), "AuthScreen に招待コードの定数がない");
assert.ok(screen.includes("checkInviteCode(") && screen.includes("invite_code: code"), "サーバー確認とフック用の値を使う");
console.log("ok 画面に招待コードを持たない");
