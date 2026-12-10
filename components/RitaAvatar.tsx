// チャットの回答の横に出す、RitaのRマーク（元ロゴのシンボル部分）
export default function RitaAvatar() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/rita-mark.png" alt="Rita" width={407} height={407} className="h-8 w-8 shrink-0 object-contain" />
  );
}
