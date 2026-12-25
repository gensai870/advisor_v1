import Link from "next/link";
import { BookOpen, FileText, Heart, ArrowRight } from "lucide-react";
import AppShell from "@/components/AppShell";
import { fetchPublishedAnnouncements } from "@/lib/announcements-server";
import { fmtDate } from "@/lib/announcements";
import RitaIcon from "@/components/RitaIcon";

export const dynamic = "force-dynamic";

const FEATURE_CARDS = [
  {
    href: "/basics",
    icon: BookOpen,
    bg: "bg-skyish",
    title: "防災の基礎知識",
    desc: "乳幼児の特性に合わせたやさしい解説",
  },
  {
    href: "/materials",
    icon: FileText,
    bg: "bg-peach",
    title: "指導案・教材",
    desc: "すぐに使えるテンプレート・資料",
  },
  {
    href: "/chat",
    icon: RitaIcon,
    bg: "bg-mint",
    title: "避難訓練2.0相談チャット",
    desc: "避難訓練2.0のナレッジをもとに答えます",
  },
  {
    href: "/chat-general",
    icon: Heart,
    bg: "bg-lilac",
    title: "なんでも相談チャット",
    desc: "現場の悩みをAIに相談できます",
  },
];

const POPULAR = ["避難のしかた（0〜2歳）", "地震のときの対応（園での備え）", "保護者への伝え方（おたより文例）"];

export default async function HomePage() {
  const notices = await fetchPublishedAnnouncements(5);
  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[2fr_1fr]">
          <div className="rounded-2xl bg-mint p-6">
            <p className="text-lg font-bold text-ink">こんにちは、先生</p>
            <p className="mt-1 text-sm text-ink-soft">今日も、子どもたちの未来のために。</p>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold text-ink-soft">今日のひとこと</p>
            <p className="mt-2 text-sm text-ink">「備えることは、子どもたちの可能性を守ること。」</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {FEATURE_CARDS.map(({ href, icon: Icon, bg, title, desc }) => (
            <Link
              key={title}
              href={href}
              className={`flex flex-col justify-between rounded-2xl ${bg} p-5 transition hover:brightness-95`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70 text-ink">
                <Icon size={18} />
              </span>
              <div className="mt-6">
                <p className="text-sm font-bold text-ink">{title}</p>
                <p className="mt-1 text-xs text-ink-soft">{desc}</p>
              </div>
              <ArrowRight size={16} className="mt-3 text-ink-soft" />
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-ink">お知らせ</p>
              <Link href="/notices" className="text-xs text-coral">一覧を見る →</Link>
            </div>
            <ul className="mt-3 space-y-2">
              {notices.map((n) => (
                <li key={n.id} className="flex gap-3 text-sm">
                  <span className="shrink-0 text-xs text-ink-soft">{fmtDate(n.published_at)}</span>
                  <Link href="/notices" className="text-ink hover:underline">{n.title}</Link>
                </li>
              ))}
              {notices.length === 0 && <li className="text-sm text-ink-soft">お知らせはまだありません。</li>}
            </ul>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-ink">よく使われているコンテンツ</p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {POPULAR.map((p) => (
                <div key={p} className="rounded-xl bg-cream p-3 text-center text-[11px] text-ink-soft">
                  {p}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
