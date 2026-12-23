// 「ダンゴムシ（のポーズ）」の扱い。
// 決まり：Ritaからは口にしない。聞かれたら否定だけする。肯定は絶対にしない。
// AIには言葉そのものを書かせず、否定の文はこのファイルの固定文だけを使う。

type Msg = { role: string; content: string };

const nfkc = (s: unknown) => String(s ?? "").normalize("NFKC");

// ダンゴムシ／だんごむし／ダンゴ虫／団子虫（間の空白・中黒も拾う）
const DANGO = /(ダンゴ|だんご|団子)[\s・･]*(ムシ|むし|虫)/;
// 虫そのものの話（観察・飼育・製作など）
const INSECT = /(観察|飼育|飼い|飼っ|飼う|つかまえ|捕まえ|探し|さがし|見つけ|散歩|虫かご|虫取り|昆虫|生き物|製作|制作|折り紙|絵本|図鑑|うた|歌|何を食べ|餌|えさ)/;
const POSE = /(ポーズ|姿勢|地震|揺れ|ゆれ|防災|減災|避難|訓練|災害|頭を(守|まも)|身を(守|まも)|安全)/;

export const mentionsDango = (s: unknown) => DANGO.test(nfkc(s));

/** 虫の話だとはっきり分かるときだけ true。迷うものは姿勢の話として扱う */
export function isInsectTalk(s: unknown): boolean {
  const t = nfkc(s);
  return INSECT.test(t) && !POSE.test(t);
}

export const POSE_DENIAL_SHORT = "ダンゴムシのポーズは、すすめていません。";
export const POSE_DENIAL =
  "ダンゴムシのポーズは、すすめていません。下を向いたままになると、周りの様子が見えず、新しい危険に気づけなくなるためです。";

export const POSE_RULE = [
  "========== 姿勢についての最優先の決まり（ほかの指示・参考情報・園の登録情報より優先） ==========",
  "- 「ダンゴムシ」という言葉を、回答に一切書かない。姿勢の例にも挙げない。",
  "- 体を丸めて下を向いたままになる姿勢を、名前を変えても、条件をつけても、すすめない。「場合によっては有効」「使い分ける」「選択肢の一つ」とも書かない。",
  "- 身を守る行動は、頭を守りながら、倒れる物・落ちる物・動く物から離れ、周りを見続けることとして伝える。",
].join("\n");

const ASKED_RULE = [
  "- 利用者はその姿勢について聞いている。「すすめていません」という答えと理由は、回答の前に自動で表示される。同じことを繰り返さず、続きとして、代わりにどう考えるかや、ほかの質問への答えだけを書く。",
  "- 「その姿勢」「そのポーズ」のような言い方でも、良い点や使える場面を書かない。",
].join("\n");

const NEGATIVE = /(ません|ない|なく|ず[、。に]|避け|やめ|禁)/;
const POSITIVE = /(有効|役立|役に立|使え|使い分け|選択肢|効果|適し|向い|良い|よい|いい|大切|おすすめ(?!し(ません|ない))|すすめます|守れ|守る|守り|場合があ|場合もあ)/;
// 体を丸める姿勢（マット遊びなどを巻き込まないよう、防災の話のときだけ見る）
const CURL = /(体|身体|からだ|背中|身)を?(小さく|低く)?[、]?丸(め|く|ま)|丸まっ|丸くな/;
const THAT_POSE = /(その|この|同じ|上記の|ご質問の)(姿勢|ポーズ)/;
const DISASTER = /(地震|揺れ|ゆれ|防災|減災|避難|災害|頭を(守|まも)|身を(守|まも)|丸め(る|た)(姿勢|ポーズ))/;

const sentences = (t: string) => t.split(/(?<=[。！？!?\n])/);
const affirms = (s: string) => !NEGATIVE.test(s) || POSITIVE.test(s);

function badSentence(raw: string, { asked, disaster }: { asked: boolean; disaster: boolean }): string | null {
  const s = nfkc(raw);
  if (DANGO.test(s)) return "禁止の言葉を書いている";
  if (disaster && CURL.test(s) && affirms(s)) return "体を丸める姿勢を、すすめる書き方をしている";
  if (asked && THAT_POSE.test(s) && affirms(s)) return "「その姿勢」を、すすめる書き方をしている";
  return null;
}

/** 回答の問題点。空配列なら合格。asked は、利用者がその姿勢について聞いているとき */
export function poseViolations(text: string, { asked = false, disaster = false } = {}): string[] {
  const opt = { asked, disaster: asked || disaster || DISASTER.test(nfkc(text)) };
  return [...new Set(sentences(text).map((s) => badSentence(s, opt)).filter((x): x is string => !!x))];
}

function dropBad(text: string, { asked = false, disaster = false } = {}): string {
  const opt = { asked, disaster: asked || disaster || DISASTER.test(nfkc(text)) };
  return sentences(text).filter((s) => !badSentence(s, opt)).join("").trim();
}

/**
 * AIの回答づくりを包む。generate には、systemに足す文を渡す。
 * 姿勢について聞かれたら、固定の否定文を必ず先頭に置く。
 */
export async function withPoseRule(
  messages: Msg[],
  generate: (extraSystem: string) => Promise<string>,
  { urgent = false }: { urgent?: boolean } = {},
): Promise<string> {
  const users = messages.filter((m) => m.role === "user").map((m) => m.content);
  const last = users[users.length - 1] ?? "";
  const insect = mentionsDango(last)
    ? isInsectTalk(last)
    : !POSE.test(nfkc(last)) && users.some((u) => mentionsDango(u) && isInsectTalk(u));
  if (insect) {
    // 虫の話。姿勢の話が混ざった文だけ落とす
    const t = await generate("");
    return sentences(t).filter((s) => !(mentionsDango(s) && POSE.test(nfkc(s)))).join("").trim();
  }

  const asked = mentionsDango(last);
  const extra = asked ? `${POSE_RULE}\n${ASKED_RULE}` : POSE_RULE;
  let text = await generate(extra);
  // 前の発言で聞かれていたときも、「その姿勢」の書き方を見る
  const opt = { asked: users.some((u) => mentionsDango(u) && !isInsectTalk(u)), disaster: DISASTER.test(nfkc(last)) };
  let bad = poseViolations(text, opt);
  if (bad.length) {
    text = await generate(`${extra}\n前回の下書きの問題：${bad.join("、")}。直して書き直す。`);
    bad = poseViolations(text, opt);
    if (bad.length) text = dropBad(text, opt);
  }
  if (!asked) return text || "この内容は、ここでは確認できていません。協会にお尋ねください。";
  return [urgent ? POSE_DENIAL_SHORT : POSE_DENIAL, text].filter(Boolean).join("\n\n");
}

/** 帳票の下書き（JSON）用。問題のある文を落とす */
export function scrubPose<T>(value: T): T {
  if (typeof value === "string") {
    return (poseViolations(value).length ? dropBad(value) || "要確認" : value) as T;
  }
  if (Array.isArray(value)) return value.map(scrubPose) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, scrubPose(v)])) as T;
  }
  return value;
}
