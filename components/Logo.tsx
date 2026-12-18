// 全ページ共通のロゴ（横長）。画像は public/rita-logo.png
export default function Logo({ subtitle = true }: { subtitle?: boolean }) {
  return (
    <div className="flex flex-col items-start gap-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/rita-logo.png"
        alt="乳幼児防災AIアドバイザー Rita"
        width={881}
        height={407}
        className={subtitle ? "h-14 w-auto max-w-none" : "h-10 w-auto max-w-none"}
      />
      {subtitle && <div className="text-[11px] text-ink-soft">子どものいのちと、育ちを守る。</div>}
    </div>
  );
}
