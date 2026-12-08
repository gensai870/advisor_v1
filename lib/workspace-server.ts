import { createClient } from "@/lib/supabase-server";
import { buildWorkspaceBlock, type WsItem } from "@/lib/workspace";

/** ログイン中の園の登録内容を、チャットのsystemに足す文章にする。失敗しても、チャットは止めない（空文字） */
export async function getWorkspaceBlock(query: string): Promise<string> {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return "";
    const { data, error } = await supabase
      .from("ws_items")
      .select("id,kind,title,content,folder_id,enabled,size,created_at,updated_at")
      .eq("user_id", user.id)
      .in("kind", ["instruction", "memory", "file"]);
    if (error || !data) return "";
    return buildWorkspaceBlock(data as WsItem[], query);
  } catch {
    return "";
  }
}

/** ログイン必須のAPI用。未ログインなら null */
export async function requireUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { supabase, user };
}

/** テーブルが未作成（SQL未実行）のエラーか */
export function isMissingTable(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "42P01" || error.code === "PGRST205" || /ws_items/.test(error.message ?? "") && /(does not exist|schema cache)/.test(error.message ?? "");
}
