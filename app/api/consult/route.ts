import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { SYSTEM_PROMPT } from "@/lib/knowledge.generated.js";
import { respond } from "@/lib/respond.js";
import { isEmergency } from "@/lib/guard.js";
import { isQuotaError, QUOTA_ERROR_CODE } from "@/lib/openai-errors";
import { logChatToDrive } from "@/lib/drive-log";
import { getWorkspaceBlock } from "@/lib/workspace-server";
import { FORMAT_RULE } from "@/lib/plain-text";
import { chatCreate } from "@/lib/openai-chat";
import { resolveModel } from "@/lib/models";
import { withPoseRule } from "@/lib/pose-rule";
import { DRILL_COUNT_RULE } from "@/lib/safety-facts";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_MESSAGES = 20;
const MAX_CHARS = 2000;

// 園の登録情報を使った回答には、出どころを添える（協会の見解と区別するため）
const SOURCE_RULE =
  "【出どころのルール】園が登録した情報（避難場所・人数・建物など）を回答に使ったときは、回答の最後に「（園の登録情報による）」と必ず書く。使っていないときは書かない。";

// 認証は middleware.ts（ログイン必須）で行う。/api/chat と同じ扱い。
export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "現在ご利用いただけません。" }, { status: 500 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "入力が正しくありません。" }, { status: 400 });
  }
  const raw: any[] = Array.isArray(body?.messages) ? body.messages : [];
  const messages = raw
    .filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role as "user" | "assistant", content: (m.content as string).slice(0, MAX_CHARS) }))
    .slice(-MAX_MESSAGES);
  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return NextResponse.json({ error: "質問を入力してください。" }, { status: 400 });
  }

  const client = new OpenAI({ apiKey });
  const model = resolveModel(body?.model);
  // その園が「データ管理」に登録した指示・メモ・資料（その園のチャットにだけ反映）
  const workspace = await getWorkspaceBlock(messages[messages.length - 1].content);

  try {
    const text = await withPoseRule(
      messages,
      async (poseRule) => {
        const { text, flags } = await respond({
          messages,
          system: [SYSTEM_PROMPT, DRILL_COUNT_RULE, workspace, workspace && SOURCE_RULE, FORMAT_RULE, poseRule].filter(Boolean).join("\n\n"),
          complete: async (msgs: any[], { temperature }: { temperature: number }) => {
            const r = await chatCreate(client, { model, messages: msgs, temperature });
            return r.choices[0]?.message?.content ?? "";
          },
        });
        console.log("[consult]", JSON.stringify(flags)); // 質問本文は記録しない
        return text;
      },
      { urgent: isEmergency(messages[messages.length - 1].content) },
    );
    logChatToDrive("consult", messages, text);
    return NextResponse.json({ reply: text });
  } catch (err: any) {
    console.error("[consult] error", err?.status ?? "", err?.code ?? "");
    if (isQuotaError(err)) {
      return NextResponse.json({ error: QUOTA_ERROR_CODE }, { status: 429 });
    }
    return NextResponse.json({ error: "現在ご利用いただけません。しばらくしてからお試しください。" }, { status: 502 });
  }
}
