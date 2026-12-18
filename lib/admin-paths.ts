/**
 * ログイン前（ゲスト）のアクセスの扱い。middleware.ts から使う。
 * 管理者ページ（/admin）に未ログインで来たら、会員用ではなく、管理者用のログイン画面へ送る。
 */
export const ADMIN_LOGIN_PATH = "/admin/login";

// ログインなしで開けるパス（前方一致）。/api/admin/* は、各ハンドラーで管理者かどうかを確認する。
export const PUBLIC_PATHS = ["/login", "/regist", "/api/auth", "/auth/callback", "/api/admin", "/api/keepalive", ADMIN_LOGIN_PATH];

export function isAdminArea(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

/** ゲストの転送先。null ならそのまま開ける */
export function guestRedirectTarget(pathname: string): string | null {
  if (pathname === "/") return null;
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) return null;
  return isAdminArea(pathname) ? ADMIN_LOGIN_PATH : "/login";
}
