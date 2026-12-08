import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/workspace-server";
import { LIMITS } from "@/lib/workspace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// 変更：名前・内容・オン/オフ・フォルダ。RLS により、本人の分だけが対象。
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const u = await requireUser();
  if (!u) return NextResponse.json({ error: "login" }, { status: 401 });
  if (!UUID.test(params.id)) return NextResponse.json({ error: "id" }, { status: 400 });
  const { supabase, user } = u;

  const cur = await supabase.from("ws_items").select("id,kind").eq("id", params.id).eq("user_id", user.id).maybeSingle();
  if (!cur.data) return NextResponse.json({ error: "not-found" }, { status: 404 });
  const kind = cur.data.kind as string;

  const body = (await req.json().catch(() => null)) as {
    title?: unknown;
    content?: unknown;
    enabled?: unknown;
    folder_id?: unknown;
  } | null;
  if (!body) return NextResponse.json({ error: "body" }, { status: 400 });

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.title === "string") {
    const t = body.title.trim().slice(0, LIMITS.titleChars);
    if (kind === "folder" && !t) return NextResponse.json({ error: "名前を入力してください。" }, { status: 400 });
    patch.title = t;
  }
  if (typeof body.content === "string" && (kind === "instruction" || kind === "memory")) {
    const c = body.content.trim();
    const max = kind === "instruction" ? LIMITS.instructionChars : LIMITS.memoryChars;
    if (!c) return NextResponse.json({ error: "内容を入力してください。" }, { status: 400 });
    if (c.length > max) return NextResponse.json({ error: `長すぎます（${max}文字まで）。` }, { status: 400 });
    patch.content = c;
    patch.size = c.length;
  }
  if (typeof body.enabled === "boolean" && kind !== "folder") patch.enabled = body.enabled;
  if (kind === "file" && "folder_id" in body) {
    if (body.folder_id === null || body.folder_id === "") {
      patch.folder_id = null;
    } else if (typeof body.folder_id === "string" && UUID.test(body.folder_id)) {
      const f = await supabase.from("ws_items").select("id").eq("id", body.folder_id).eq("user_id", user.id).eq("kind", "folder").maybeSingle();
      if (!f.data) return NextResponse.json({ error: "folder" }, { status: 400 });
      patch.folder_id = body.folder_id;
    } else {
      return NextResponse.json({ error: "folder" }, { status: 400 });
    }
  }

  const { error } = await supabase.from("ws_items").update(patch).eq("id", params.id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "保存できませんでした。" }, { status: 502 });
  return NextResponse.json({ ok: true });
}

// 削除。フォルダを消すと、中のファイルは「フォルダなし」に戻る（DBの設定）。
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const u = await requireUser();
  if (!u) return NextResponse.json({ error: "login" }, { status: 401 });
  if (!UUID.test(params.id)) return NextResponse.json({ error: "id" }, { status: 400 });
  const { error } = await u.supabase.from("ws_items").delete().eq("id", params.id).eq("user_id", u.user.id);
  if (error) return NextResponse.json({ error: "削除できませんでした。" }, { status: 502 });
  return NextResponse.json({ ok: true });
}
