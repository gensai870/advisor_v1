import { NextRequest, NextResponse } from "next/server";
import { requireUser, isMissingTable } from "@/lib/workspace-server";
import { LIMITS, FILE_EXTENSIONS, extractFileText, fileExt } from "@/lib/workspace";

export const runtime = "nodejs";
export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Result = { name: string; ok: boolean; message?: string };

// ファイルを受け取り、文章を取り出して保存する（元のファイルは保存しない）。
export async function POST(req: NextRequest) {
  const u = await requireUser();
  if (!u) return NextResponse.json({ error: "login" }, { status: 401 });
  const { supabase, user } = u;

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "ファイルを読み取れませんでした。" }, { status: 400 });
  const files = form.getAll("files").filter((f): f is File => typeof f !== "string");
  if (!files.length) return NextResponse.json({ error: "ファイルを選んでください。" }, { status: 400 });

  let folderId: string | null = null;
  const fid = form.get("folder_id");
  if (typeof fid === "string" && fid) {
    if (!UUID.test(fid)) return NextResponse.json({ error: "folder" }, { status: 400 });
    const f = await supabase.from("ws_items").select("id").eq("id", fid).eq("user_id", user.id).eq("kind", "folder").maybeSingle();
    if (!f.data) return NextResponse.json({ error: "folder" }, { status: 400 });
    folderId = fid;
  }

  const cur = await supabase.from("ws_items").select("kind,size").eq("user_id", user.id);
  if (cur.error) {
    if (isMissingTable(cur.error)) return NextResponse.json({ error: "not-ready" }, { status: 503 });
    return NextResponse.json({ error: "保存できませんでした。" }, { status: 502 });
  }
  let itemCount = cur.data?.length ?? 0;
  let fileCount = (cur.data ?? []).filter((r: any) => r.kind === "file").length;
  let totalChars = (cur.data ?? []).filter((r: any) => r.kind === "file").reduce((n: number, r: any) => n + (r.size ?? 0), 0);

  const results: Result[] = [];
  for (const file of files.slice(0, 10)) {
    const name = (file.name || "file").slice(0, LIMITS.titleChars);
    const fail = (message: string) => results.push({ name, ok: false, message });
    if (!FILE_EXTENSIONS.includes(fileExt(name))) {
      fail("この形式は読み取れません（txt・md・csv・docx・pdf）。");
      continue;
    }
    if (file.size > LIMITS.uploadBytes) {
      fail("ファイルが大きすぎます（4MBまで）。");
      continue;
    }
    if (fileCount >= LIMITS.files || itemCount >= LIMITS.items) {
      fail("登録できるファイル数の上限です。");
      continue;
    }
    let text: string;
    try {
      text = await extractFileText(name, Buffer.from(await file.arrayBuffer()));
    } catch {
      fail("読み取れませんでした（壊れている、パスワード付き、または画像だけのファイルかもしれません）。");
      continue;
    }
    if (!text) {
      fail("文章を取り出せませんでした（画像だけのPDFなどは読めません）。");
      continue;
    }
    let note: string | undefined;
    if (text.length > LIMITS.fileTextChars) {
      text = text.slice(0, LIMITS.fileTextChars);
      note = `長いため、先頭の${LIMITS.fileTextChars.toLocaleString()}文字だけ保存しました。`;
    }
    if (totalChars + text.length > LIMITS.fileTotalChars) {
      fail("ファイル全体の文字数の上限です。不要なファイルを削除してください。");
      continue;
    }
    const { error } = await supabase
      .from("ws_items")
      .insert({ user_id: user.id, kind: "file", title: name, content: text, folder_id: folderId, size: text.length });
    if (error) {
      fail("保存できませんでした。");
      continue;
    }
    itemCount++;
    fileCount++;
    totalChars += text.length;
    results.push({ name, ok: true, message: note });
  }
  return NextResponse.json({ results });
}
