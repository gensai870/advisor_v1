// 全ページ共通のロゴ。添付の元画像（public/rita-logo.png）をそのまま表示する。
export default function Logo({ subtitle = true }: { subtitle?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/rita-logo.png"
        alt="乳幼児防災AIアドバイザー Rita"
        width={461}
        height={800}
        className={subtitle ? "h-24 w-auto" : "h-10 w-auto"}
      />
      {subtitle && <div className="text-[11px] text-ink-soft">子どものいのちと、育ちを守る。</div>}
    </div>
  );
}
