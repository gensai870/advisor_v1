// 使い方: npx tsx scripts/test-announcements.mts
import assert from "node:assert/strict";
import { fmtDate, isDateString } from "../lib/announcements.ts";

assert.equal(fmtDate("2026-12-09"), "2026.12.09");
assert.equal(fmtDate("2026-12-09T00:00:00Z"), "2026.12.09");
assert.equal(isDateString("2026-12-09"), true);
assert.equal(isDateString("2026-13-45"), false);
assert.equal(isDateString("12/09"), false);
assert.equal(isDateString(undefined), false);
console.log("ok 日付の整形と検証\n\n全1件 合格");
