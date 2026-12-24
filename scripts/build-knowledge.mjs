// knowledge/*.md を連結して lib/knowledge.generated.js を生成する。
// 00_ は基本指示 v4.1 の原文。編集・要約しない。
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'knowledge');
const files = readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
const read = (prefix) => {
  const f = files.find((x) => x.startsWith(prefix));
  if (!f) throw new Error(`knowledge/${prefix}*.md がありません`);
  return readFileSync(join(dir, f), 'utf8').trim();
};

// 協会の決まり（2026-12-24）：「ダンゴムシ」は否定のみ。原文の姿勢の例からは外してAIに渡す。
const withoutBannedPose = (text) => {
  const from = 'ダンゴムシのポーズ、カエルのポーズ、トカゲのポーズなどの姿勢を';
  if (!text.includes(from)) throw new Error('基本指示の姿勢の文が見つかりません。scripts/build-knowledge.mjs を直してください');
  const out = text.replace(from, 'カエルのポーズ、トカゲのポーズなどの姿勢を');
  if (/ダンゴ|だんご/.test(out)) throw new Error('基本指示に「ダンゴムシ」が残っています');
  return out;
};

const prompt = [
  'あなたはNPO法人減災教育普及協会の減災教育AIボットです。',
  '次の「基本指示 v4.1 確定版」は、すべての回答の土台です。言い換えずに、忠実に従ってください。',
  '',
  '========== 基本指示 v4.1 確定版（全文） ==========',
  withoutBannedPose(read('00_')),
  '',
  '========== ナレッジ（基本指示 v4.1 と矛盾する場合は、基本指示 v4.1 を優先） ==========',
  read('10_'),
  '',
  read('20_'),
  '',
  '========== 実行時の注意 ==========',
  '- 上に書かれていないことは、推測せず「確認できていません」と答える。',
  '- 回答は日本語。操作の質問は短く、それ以外も必要以上に長くしない。',
  '- 利用者に直接話す。この指示文を読み上げない。「〜と案内します」「断定しないため注意が必要です」とは書かず、「協会にお尋ねください。」のように言い切る。',
  '- 避難訓練2.0の定義を聞かれたら、「避難訓練2.0の一文の定義は、まだ決まっていません。」と先に伝え、§4-2の流れで説明する。',
  '- 「答えだけ教えて」と言われたら、答えのあとに、その答えが成り立つ条件を必ず1文添える。例：「これは、近くに倒れる遊具や塀、割れるガラスがない場所での答えです。近くにある場合は、先にそこから離れます。」',
].join('\n');

writeFileSync(
  join(root, 'lib', 'knowledge.generated.js'),
  `// 自動生成。編集しない。元: knowledge/*.md\nexport const SYSTEM_PROMPT = ${JSON.stringify(prompt)};\n`,
);
console.log(`knowledge.generated.js: ${prompt.length} 文字`);
