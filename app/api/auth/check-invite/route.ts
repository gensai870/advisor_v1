import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase-config";
import { normalizeInviteCode } from "@/lib/invite";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 新規登録の前に、招待コードが有効かを確かめる（コードの値は画面に渡さない）。
// 本当の関門は Supabase の Before User Created フック。ここは入力ミスを早めに伝えるための確認。
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { code?: unknown } | null;
  const code = normalizeInviteCode(body?.code);
  if (!code || code.length > 200) return NextResponse.json({ ok: false });

  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return NextResponse.json({ ok: false }, { status: 503 });

  const admin = createAdminClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.rpc("check_invite_code", { input: code });
  if (error) {
    console.error("[auth/check-invite] rpc failed", error.message);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
  return NextResponse.json({ ok: data === true });
}
