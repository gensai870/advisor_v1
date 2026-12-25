// 「ダンゴムシ（のポーズ）」の扱い。
// 決まり：Ritaからは口にしない。聞かれたら否定だけする。肯定は絶対にしない。
// AIには言葉そのものを書かせず、否定の文はこのファイルの固定文だけを使う。
// 例外（2026-12-26 塙さん）：ユレタマットの上で、安定しないこと・周りを確認できないことを知る体験だけは案内してよい。
// 聞かれたときだけ、ねらいと「身を守る姿勢としてはすすめていない」を必ず一緒に出す（固定文）。

type Msg = { role: string; content: string };

const nfkc = (s: unknown) => String(s ?? "").normalize("NFKC");

// ダンゴムシ／だんごむし／ダンゴ虫／団子虫（間の空白・中黒も拾う）
const DANGO = /(ダンゴ|だんご|団子)[\s・･]*(ムシ|むし|虫)/;
// 虫そのものの話（観察・飼育・製作など）
const INSECT = /(観察|飼育|飼い|飼っ|飼う|つかまえ|捕まえ|探し|さがし|見つけ|散歩|虫かご|虫取り|昆虫|生き物|製作|制作|折り紙|絵本|図鑑|うた|歌|何を食べ|餌|えさ)/;
const POSE = /(ポーズ|姿勢|地震|揺れ|ゆれ|防災|減災|避難|訓練|災害|頭を(守|まも)|身を(守|まも)|安全)/;

// どこでも地震体験マット「YURETA」。「揺れた」の意味の「ゆれた」「ユレタら」は拾わない
const YURETA = /(YURETA|ユレタ(?!ら|とき|時|ん|の?後|り)|ゆれた[\s「」]*(マット|体験|シート)|(地震|揺れ|ゆれ)体験マット)/i;
// ユレタマットを使わない話（ふつうのマットなど）は例外にしない
const NO_YURETA = /(YURETA|ユレタ|ゆれた|体験マット)(マット|体験)?[\s「」]*(が|は|も|を|で|じゃ|では)?[\s]*(ない|なく|なし|無い|無し|無く|以外|持って(い)?(ない|ません)|ありません|使わ(ない|ず|なく))/i;
const TRY = /(なら|上で|やって|やら|してみ|させ|試|体験し|体験する|体験は|その|あの)/;

export const mentionsDango = (s: unknown) => DANGO.test(nfkc(s));

/** 虫の話だとはっきり分かるときだけ true。迷うものは姿勢の話として扱う */
export function isInsectTalk(s: unknown): boolean {
  const t = nfkc(s);
  return INSECT.test(t) && !POSE.test(t);
}

export const POSE_DENIAL_SHORT = "ダンゴムシのポーズは、すすめていません。";
export const POSE_DENIAL =
  "ダンゴムシのポーズは、すすめていません。下を向いたままになると、周りの様子が見えず、新しい危険に気づけなくなるためです。";

export const YURETA_EXPERIENCE =
  "ユレタマットの上で、ダンゴムシのポーズを試す体験はできます。ねらいは、体が安定しないことと、下を向いて周りの危険を確認できないことを、実際に感じることです。地震から身を守る練習ではありません。身を守る姿勢としては、すすめていません。";

/** ユレタマットでの体験について聞いているか（users は利用者の発言を古い順に並べたもの） */
export function asksYuretaExperience(users: string[]): boolean {
  const last = nfkc(users[users.length - 1]);
  const before = users.slice(0, -1);
  if (NO_YURETA.test(last)) return false;
  if (mentionsDango(last)) {
    return YURETA.test(last) || (/体験/.test(last) && before.some((u) => mentionsDango(u) && YURETA.test(nfkc(u)) && !NO_YURETA.test(nfkc(u))));
  }
  // 「ダンゴムシは？」→「ユレタマットならやってもいい？」
  const prev = before[before.length - 1] ?? "";
  return YURETA.test(last) && TRY.test(last) && mentionsDango(prev) && !isInsectTalk(prev);
}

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

const YURETA_RULE = [
  "- 利用者は、どこでも地震体験マット「YURETA」（ユレタ）での体験について聞いている。体験ができること、そのねらい、身を守る姿勢としてはすすめていないことは、回答の前に自動で表示される。同じことを繰り返さず、続きだけを書く。",
  "- 姿勢の名前や形は書かず「体験」とだけ書く。揺れに耐える練習、上手にできるようにする練習、身を守る方法としては書かない。",
  "- 続きに書いてよい進め方は次だけ：①事前学習（その場所で想定される被害と事前の対策を学ぶ）→②実践（想定される被害を意識しながら揺れを体感する）→③ふり返り（気づいたことを事前の対策の改善につなげる）。",
  "- 安全のために必ず伝えること：子どもだけで行わず、必ず大人が立ち会う。体調に不安がある人や持病・妊娠中などの人は事前に確認する。眼鏡やアクセサリーなど、外れると危ない物は外す。",
  "- 時間・回数・揺らし方・対象年齢など、ここに書いていない具体的なことは作らず、確認できていないと伝えて協会に尋ねるよう案内する。",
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
  // 揺れている最中などの緊急時は、体験の案内をしない
  const yureta = !urgent && asksYuretaExperience(users);
  const insect = yureta ? false : mentionsDango(last)
    ? isInsectTalk(last)
    : !POSE.test(nfkc(last)) && users.some((u) => mentionsDango(u) && isInsectTalk(u));
  if (insect) {
    // 虫の話。姿勢の話が混ざった文だけ落とす
    const t = await generate("");
    return sentences(t).filter((s) => !(mentionsDango(s) && POSE.test(nfkc(s)))).join("").trim();
  }

  const asked = mentionsDango(last);
  const extra = yureta ? `${POSE_RULE}\n${YURETA_RULE}` : asked ? `${POSE_RULE}\n${ASKED_RULE}` : POSE_RULE;
  let text = await generate(extra);
  // 前の発言で聞かれていたときも、「その姿勢」の書き方を見る
  const opt = { asked: users.some((u) => mentionsDango(u) && !isInsectTalk(u)), disaster: DISASTER.test(nfkc(last)) };
  let bad = poseViolations(text, opt);
  if (bad.length) {
    text = await generate(`${extra}\n前回の下書きの問題：${bad.join("、")}。直して書き直す。`);
    bad = poseViolations(text, opt);
    if (bad.length) text = dropBad(text, opt);
  }
  if (yureta) return [YURETA_EXPERIENCE, text].filter(Boolean).join("\n\n");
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
