import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase-server";
import { isAdminEmail } from "@/lib/members";
import { SUPABASE_URL } from "@/lib/supabase-config";

export const dynamic = "force-dynamic";

// 管理者だけが、会員の「決済済み／未決済」を切り替える。app_metadata.paid に保存（本人は書き換えられない）。
export async function POST(request: Request) {
  const { data } = await createClient().auth.getUser();
  if (!isAdminEmail(data.user?.email)) return NextResponse.json({ ok: false }, { status: 403 });

  const body = (await request.json().catch(() => null)) as { id?: unknown; paid?: unknown } | null;
  if (!body || typeof body.id !== "string" || !body.id || typeof body.paid !== "boolean") {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return NextResponse.json({ ok: false }, { status: 503 });

  const admin = createAdminClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await admin.auth.admin.updateUserById(body.id, { app_metadata: { paid: body.paid } });
  if (error) return NextResponse.json({ ok: false }, { status: 502 });
  return NextResponse.json({ ok: true });
}
