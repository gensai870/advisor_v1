import { createClient } from "@/lib/supabase-server";
import type { Announcement } from "@/lib/announcements";

/** 会員向け：公開中のお知らせ（新しい順）。テーブル未作成などで読めなければ空 */
export async function fetchPublishedAnnouncements(limit?: number): Promise<Announcement[]> {
  try {
    let q = createClient()
      .from("announcements")
      .select("id,title,body,published_at,published")
      .eq("published", true)
      .order("published_at", { ascending: false })
      .order("created_at", { ascending: false });
    if (limit) q = q.limit(limit);
    const { data, error } = await q;
    if (error || !data) return [];
    return data as Announcement[];
  } catch {
    return [];
  }
}
