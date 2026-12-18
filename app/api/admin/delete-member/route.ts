import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase-server";
import { isAdminEmail } from "@/lib/members";
import { SUPABASE_URL } from "@/lib/supabase-config";

export const dynamic = "force-dynamic";

// 管理者だけが、会員アカウントを削除する（元に戻せない）。管理者本人・管理者アドレスは削除できない。
// データ管理の登録内容（ws_items）は、外部キーの cascade で一緒に消える。
export async function POST(request: Request) {
  const { data } = await createClient().auth.getUser();
  if (!isAdminEmail(data.user?.email)) return NextResponse.json({ ok: false }, { status: 403 });

  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  if (!body || typeof body.id !== "string" || !body.id) return NextResponse.json({ ok: false }, { status: 400 });
  if (body.id === data.user?.id) return NextResponse.json({ ok: false, reason: "self" }, { status: 400 });

  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return NextResponse.json({ ok: false }, { status: 503 });

  const admin = createAdminClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const target = await admin.auth.admin.getUserById(body.id);
  if (target.error || !target.data.user) return NextResponse.json({ ok: false }, { status: 404 });
  if (isAdminEmail(target.data.user.email)) return NextResponse.json({ ok: false, reason: "admin" }, { status: 400 });

  const { error } = await admin.auth.admin.deleteUser(body.id);
  if (error) return NextResponse.json({ ok: false }, { status: 502 });
  console.log("[admin/delete-member] deleted", body.id);
  return NextResponse.json({ ok: true });
}
