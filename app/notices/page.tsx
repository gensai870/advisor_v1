import AppShell from "@/components/AppShell";
import { fetchPublishedAnnouncements } from "@/lib/announcements-server";
import { fmtDate } from "@/lib/announcements";

export const dynamic = "force-dynamic";

export default async function NoticesPage() {
  const items = await fetchPublishedAnnouncements(100);
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-6">
        <h1 className="text-xl font-bold text-ink">お知らせ・更新情報</h1>
        {items.length === 0 && <p className="rounded-2xl bg-white p-5 text-sm text-ink-soft shadow-sm">お知らせはまだありません。</p>}
        <ul className="space-y-3">
          {items.map((a) => (
            <li key={a.id} className="rounded-2xl bg-white p-5 shadow-sm">
              <p className="text-xs text-ink-soft">{fmtDate(a.published_at)}</p>
              <p className="mt-1 text-sm font-bold text-ink">{a.title}</p>
              {a.body && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-ink-soft">{a.body}</p>}
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
