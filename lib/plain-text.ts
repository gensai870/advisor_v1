// チャットの表示は、記号（** や ###）をそのまま出さない。
// AIへの指示（FORMAT_RULE）で防ぎ、それでも混ざった記号は表示時に取り除く。
export const FORMAT_RULE =
  "【表記のルール】回答にマークダウン記号（**、__、#、見出し記号、表、コードの囲み）は使わない。強調したい語は「」で囲む。見出しは【】で囲む。箇条書きは「・」または「1.」を使う。";

export function toPlainText(s: string): string {
  return s
    .replace(/```[a-z]*\n?/gi, "")
    .replace(/^\s{0,3}#{1,6}\s*(.+)$/gm, "【$1】")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/__([^_\n]+)__/g, "$1")
    .replace(/^(\s*)[-*]\s+/gm, "$1・")
    .replace(/\*\*/g, "");
}
