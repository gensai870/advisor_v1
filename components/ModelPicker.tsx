"use client";

import { useEffect, useState } from "react";
import { DEFAULT_MODEL, MODELS, MODEL_STORAGE_KEY, resolveModel } from "@/lib/models";

export function getSelectedModel(): string {
  try {
    return resolveModel(localStorage.getItem(MODEL_STORAGE_KEY));
  } catch {
    return DEFAULT_MODEL;
  }
}

// 回答に使うAIモデルを選ぶ（この端末のブラウザに記憶）
export default function ModelPicker() {
  const [model, setModel] = useState(DEFAULT_MODEL);
  useEffect(() => setModel(getSelectedModel()), []);
  return (
    <label className="mx-auto mb-2 flex max-w-2xl items-center justify-end gap-2 text-xs text-ink-soft">
      AIモデル
      <select
        value={model}
        onChange={(e) => {
          setModel(e.target.value);
          try {
            localStorage.setItem(MODEL_STORAGE_KEY, e.target.value);
          } catch {}
        }}
        className="rounded-lg border border-black/10 bg-white px-2 py-1 text-xs text-ink"
      >
        {MODELS.map((m) => (
          <option key={m.id} value={m.id}>{m.label}</option>
        ))}
      </select>
    </label>
  );
}
