import { NextRequest, NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase-server";
import { isAdminEmail } from "@/lib/members";
import { SUPABASE_URL } from "@/lib/supabase-config";
import { ANNOUNCEMENT_LIMITS, isDateString } from "@/lib/announcements";

export const dynamic = "force-dynamic";

async function adminDb() {
  const { data } = await createClient().auth.getUser();
  if (!isAdminEmail(data.user?.email)) return null;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createAdminClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

const COLS = "id,title,body,published_at,published";

// 管理者：非公開も含めて全部
export async function GET() {
  const db = await adminDb();
  if (!db) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { data, error } = await db
    .from("announcements")
    .select(COLS)
    .order("published_at", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) {
    const missing = error.code === "42P01" || error.code === "PGRST205";
    return NextResponse.json({ ready: !missing, items: [] }, { status: missing ? 200 : 502 });
  }
  return NextResponse.json({ ready: true, items: data });
}

export async function POST(req: NextRequest) {
  const db = await adminDb();
  if (!db) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const b = (await req.json().catch(() => null)) as { title?: unknown; body?: unknown; published_at?: unknown } | null;
  const title = typeof b?.title === "string" ? b.title.trim() : "";
  const body = typeof b?.body === "string" ? b.body.trim() : "";
  if (!title) return NextResponse.json({ error: "タイトルを入力してください。" }, { status: 400 });
  if (title.length > ANNOUNCEMENT_LIMITS.title || body.length > ANNOUNCEMENT_LIMITS.body) {
    return NextResponse.json({ error: "長すぎます。" }, { status: 400 });
  }
  const row: Record<string, unknown> = { title, body };
  if (b?.published_at !== undefined && b.published_at !== "") {
    if (!isDateString(b.published_at)) return NextResponse.json({ error: "日付が正しくありません。" }, { status: 400 });
    row.published_at = b.published_at;
  }
  const { error } = await db.from("announcements").insert(row);
  if (error) return NextResponse.json({ error: "保存できませんでした。" }, { status: 502 });
  return NextResponse.json({ ok: true });
}
