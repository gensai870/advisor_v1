import type OpenAI from "openai";

// 新しいモデルが temperature などの指定を受け付けない場合は、指定を外してもう一度呼ぶ。
export async function chatCreate(
  client: OpenAI,
  params: OpenAI.Chat.ChatCompletionCreateParamsNonStreaming,
) {
  try {
    return await client.chat.completions.create(params);
  } catch (err: any) {
    const msg = String(err?.message ?? "");
    if (err?.status === 400 && /temperature|max_tokens|unsupported/i.test(msg)) {
      const { temperature, ...rest } = params as any;
      void temperature;
      if ("max_tokens" in rest) {
        rest.max_completion_tokens = rest.max_tokens;
        delete rest.max_tokens;
      }
      return await client.chat.completions.create(rest);
    }
    throw err;
  }
}
