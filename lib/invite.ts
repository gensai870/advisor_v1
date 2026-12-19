// 新規登録の招待コード。値はデータベース（private.invite_codes）にだけ置き、画面のコードには書かない。

export function normalizeInviteCode(input: unknown): string {
  return typeof input === "string" ? input.trim() : "";
}

// 招待コードが違うために Supabase が登録を断ったか（Before User Created フックの返す文言）
export function isInviteRejected(message: string | null | undefined): boolean {
  return typeof message === "string" && message.includes("invalid_invite_code");
}

export type InviteCheck = "ok" | "invalid" | "unavailable";

// 画面から、サーバーに招待コードを確かめてもらう
export async function checkInviteCode(code: string, fetcher: typeof fetch = fetch): Promise<InviteCheck> {
  try {
    const res = await fetcher("/api/auth/check-invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    if (res.status === 503 || res.status >= 500) return "unavailable";
    const body = (await res.json().catch(() => null)) as { ok?: unknown } | null;
    return body?.ok === true ? "ok" : "invalid";
  } catch {
    return "unavailable";
  }
}
