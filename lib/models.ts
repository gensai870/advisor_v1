// チャットで選べるAIモデル（OpenAI）。ここに無いモデル名は受け付けない。
export const MODELS = [
  { id: "gpt-4o-mini", label: "gpt-4o-mini" },
  { id: "gpt-6-luna", label: "gpt-6-luna（高速・低価格）" },
  { id: "gpt-5.5", label: "gpt-5.5" },
  { id: "gpt-5.5-pro", label: "gpt-5.5-pro" },
] as const;

export const DEFAULT_MODEL = "gpt-4o-mini";
export const MODEL_STORAGE_KEY = "advisor.model";

export function resolveModel(id: unknown, fallback: string = DEFAULT_MODEL): string {
  return typeof id === "string" && MODELS.some((m) => m.id === id) ? id : fallback;
}
