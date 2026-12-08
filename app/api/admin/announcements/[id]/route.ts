import { NextRequest, NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase-server";
import { isAdminEmail } from "@/lib/members";
import { SUPABASE_URL } from "@/lib/supabase-config";
import { ANNOUNCEMENT_LIMITS, isDateString } from "@/lib/announcements";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function adminDb() {
  const { data } = await createClient().auth.getUser();
  if (!isAdminEmail(data.user?.email)) return null;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createAdminClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const db = await adminDb();
  if (!db) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (!UUID.test(params.id)) return NextResponse.json({ error: "id" }, { status: 400 });
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return NextResponse.json({ error: "body" }, { status: 400 });
  const patch: Record<string, unknown> = {};
  if (typeof b.title === "string") {
    const t = b.title.trim();
    if (!t || t.length > ANNOUNCEMENT_LIMITS.title) return NextResponse.json({ error: "タイトルが正しくありません。" }, { status: 400 });
    patch.title = t;
  }
  if (typeof b.body === "string") {
    if (b.body.length > ANNOUNCEMENT_LIMITS.body) return NextResponse.json({ error: "長すぎます。" }, { status: 400 });
    patch.body = b.body.trim();
  }
  if (typeof b.published === "boolean") patch.published = b.published;
  if (b.published_at !== undefined) {
    if (!isDateString(b.published_at)) return NextResponse.json({ error: "日付が正しくありません。" }, { status: 400 });
    patch.published_at = b.published_at;
  }
  if (!Object.keys(patch).length) return NextResponse.json({ error: "body" }, { status: 400 });
  const { error } = await db.from("announcements").update(patch).eq("id", params.id);
  if (error) return NextResponse.json({ error: "保存できませんでした。" }, { status: 502 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const db = await adminDb();
  if (!db) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (!UUID.test(params.id)) return NextResponse.json({ error: "id" }, { status: 400 });
  const { error } = await db.from("announcements").delete().eq("id", params.id);
  if (error) return NextResponse.json({ error: "削除できませんでした。" }, { status: 502 });
  return NextResponse.json({ ok: true });
}
