// チャットで選べるAIモデル（OpenAI）。ここに無いモデル名は受け付けず、標準のモデルで答える。
export const MODELS = [
  { id: "gpt-6-luna", label: "gpt-6-luna" },
] as const;

export const DEFAULT_MODEL = "gpt-6-luna";
export const MODEL_STORAGE_KEY = "advisor.model";

export function resolveModel(id: unknown, fallback: string = DEFAULT_MODEL): string {
  return typeof id === "string" && MODELS.some((m) => m.id === id) ? id : fallback;
}
