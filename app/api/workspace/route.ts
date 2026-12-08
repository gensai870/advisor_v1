import { NextRequest, NextResponse } from "next/server";
import { requireUser, isMissingTable } from "@/lib/workspace-server";
import { LIMITS } from "@/lib/workspace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const META = "id,kind,title,folder_id,enabled,size,created_at,updated_at";

// 一覧。ファイルの本文は返さない（重いため）。
export async function GET() {
  const u = await requireUser();
  if (!u) return NextResponse.json({ error: "login" }, { status: 401 });
  const { supabase, user } = u;

  const meta = await supabase.from("ws_items").select(META).eq("user_id", user.id).order("created_at", { ascending: false });
  if (meta.error) {
    if (isMissingTable(meta.error)) return NextResponse.json({ ready: false, items: [] });
    return NextResponse.json({ error: "load" }, { status: 502 });
  }
  const text = await supabase
    .from("ws_items")
    .select("id,content")
    .eq("user_id", user.id)
    .in("kind", ["instruction", "memory"]);
  const bodies = new Map<string, string>((text.data ?? []).map((r: any) => [r.id as string, r.content as string]));
  const items = (meta.data ?? []).map((r: any) => ({ ...r, content: bodies.get(r.id) ?? "" }));
  return NextResponse.json({ ready: true, items, limits: LIMITS });
}

// 追加：指示・メモリ・フォルダ（ファイルは /api/workspace/upload）
export async function POST(req: NextRequest) {
  const u = await requireUser();
  if (!u) return NextResponse.json({ error: "login" }, { status: 401 });
  const { supabase, user } = u;

  const body = (await req.json().catch(() => null)) as { kind?: string; title?: string; content?: string } | null;
  const kind = body?.kind;
  if (kind !== "instruction" && kind !== "memory" && kind !== "folder") {
    return NextResponse.json({ error: "kind" }, { status: 400 });
  }
  const title = String(body?.title ?? "").trim().slice(0, LIMITS.titleChars);
  const content = String(body?.content ?? "").trim();
  if (kind === "folder" && !title) return NextResponse.json({ error: "名前を入力してください。" }, { status: 400 });
  if (kind !== "folder" && !content) return NextResponse.json({ error: "内容を入力してください。" }, { status: 400 });
  const max = kind === "instruction" ? LIMITS.instructionChars : kind === "memory" ? LIMITS.memoryChars : 0;
  if (content.length > max && kind !== "folder") {
    return NextResponse.json({ error: `長すぎます（${max}文字まで）。` }, { status: 400 });
  }

  const count = await supabase.from("ws_items").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if ((count.count ?? 0) >= LIMITS.items) return NextResponse.json({ error: "登録できる数の上限です。" }, { status: 400 });
  if (kind === "folder") {
    const f = await supabase.from("ws_items").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("kind", "folder");
    if ((f.count ?? 0) >= LIMITS.folders) return NextResponse.json({ error: "フォルダの上限です。" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("ws_items")
    .insert({ user_id: user.id, kind, title, content: kind === "folder" ? "" : content, size: content.length })
    .select(META)
    .single();
  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: "not-ready" }, { status: 503 });
    return NextResponse.json({ error: "保存できませんでした。" }, { status: 502 });
  }
  return NextResponse.json({ item: { ...data, content: kind === "folder" ? "" : content } });
}
