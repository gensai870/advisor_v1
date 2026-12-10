// メニューやカードに使う、RitaのRマーク（lucideのアイコンと同じ size で使える）
export default function RitaIcon({ size = 18 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/rita-mark.png" alt="" width={size} height={size} className="object-contain" style={{ width: size, height: size }} />
  );
}
