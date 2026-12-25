// なんでも相談チャット（一般AI）の回答の横に出すアイコン。ほかのチャットは RitaAvatar を使う
export default function RobotAvatar() {
  return (
    <span role="img" aria-label="AI" className="flex h-8 w-8 shrink-0 items-center justify-center text-[26px] leading-none">
      🤖
    </span>
  );
}
