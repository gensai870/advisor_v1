import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase-config";

/**
 * Supabase の自動停止（無料プランは、一定期間アクセスがないと停止）を防ぐ。
 * Vercel Cron（vercel.json）が毎日呼ぶ。認証ユーザーを1件読むだけで、データは返さない。
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return NextResponse.json({ ok: false, reason: "no-key" }, { status: 503 });
  const admin = createClient(SUPABASE_URL, key, { auth: { persistSession: false } });
  const { error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
  if (error) return NextResponse.json({ ok: false }, { status: 502 });
  return NextResponse.json({ ok: true });
}
