// 使い方: npx tsx scripts/test-admin-paths.mts
import assert from "node:assert/strict";
import { guestRedirectTarget, isAdminArea, ADMIN_LOGIN_PATH } from "../lib/admin-paths.ts";

const cases: [string, string | null][] = [
  // 管理者ページ：未ログインは、管理者用のログイン画面へ
  ["/admin/members", "/admin/login"],
  ["/admin", "/admin/login"],
  ["/admin/anything/else", "/admin/login"],
  // 管理者用ログイン画面と、管理者用API：ログインなしで開ける
  ["/admin/login", null],
  ["/api/admin/me", null],
  ["/api/admin/signout", null],
  // 会員用：従来どおり
  ["/", null],
  ["/login", null],
  ["/auth/callback", null],
  ["/api/auth/signout", null],
  ["/home", "/login"],
  ["/consult", "/login"],
  ["/api/chat", "/login"],
  ["/administrator", "/login"], // /admin で始まるだけの別パスは、管理者ページ扱いにしない
];
for (const [path, want] of cases) {
  assert.equal(guestRedirectTarget(path), want, `${path} -> ${want}`);
}
assert.equal(ADMIN_LOGIN_PATH, "/admin/login");
assert.equal(isAdminArea("/admin/members"), true);
assert.equal(isAdminArea("/administrator"), false);
console.log(`ok ${cases.length} 件の転送先`);
console.log("\n全1件 合格");
