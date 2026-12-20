import Link from "next/link";

// 管理者ページ共通の枠。会員向けの画面（AppShell）とは、別の見た目にしている。
export default function AdminConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="flex items-center justify-between bg-slate-900 px-6 py-3 text-white">
        <div className="flex items-center gap-6">
          <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold tracking-widest text-slate-900">ADMIN</span>
          <span className="text-sm font-bold">管理者ページ</span>
          <nav className="flex gap-4 text-sm text-slate-300">
            <Link href="/admin/members" className="hover:text-white">会員数</Link>
            <Link href="/admin/announcements" className="hover:text-white">お知らせ</Link>
            <Link href="/admin/usage" className="hover:text-white">OpenAI利用額</Link>
          </nav>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-300">
          <Link href="/home" className="hover:text-white">会員向けサイトへ</Link>
          <form action="/api/admin/signout" method="post">
            <button type="submit" className="rounded-md border border-slate-500 px-3 py-1 hover:bg-slate-700">
              ログアウト
            </button>
          </form>
        </div>
      </header>
      {children}
    </div>
  );
}
