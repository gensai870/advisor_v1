# 会員数ページ（管理者用）

## CLAUDE.md（概要）
- 入口：`/admin/login`（管理者専用のログイン画面。会員用 `/login` とは見た目を変えてある。新規登録はない）。ログイン後に `/admin/members` へ進む
- 場所：`/admin/members`（管理者のメールだけが見られる）。未ログインで開くと `/admin/login` へ転送される（会員用ページは、従来どおり `/login`）
- 表示：登録数、メール確認済みの数、園名・メールアドレス・担当者・登録日・メール確認の一覧（新しい順）
- 会員＝Supabase の登録ユーザー。件数は `auth.users` から数える
- コード：`lib/members.ts`、`lib/admin-paths.ts`、`middleware.ts`、`app/admin/login/page.tsx`、`app/admin/(console)/`、`app/api/admin/`。テスト：`npx tsx scripts/test-members.mts`、`npx tsx scripts/test-admin-paths.mts`

## Rules（非自明な制約）
- Vercel の環境変数が2つ必要：`SUPABASE_SERVICE_ROLE_KEY`（Supabase → Project Settings → API の service_role）、`ADMIN_EMAILS`（管理者のログインメール。カンマ区切り）
- `ADMIN_EMAILS` が未設定なら、誰も見られない（全員に「権限がありません」と出る）
- service_role キーは全権限のキー。サーバー側（このページ）だけで使い、`NEXT_PUBLIC_` を付けない。GitHub・チャットに貼らない
- メールアドレスと担当者名は、個人情報。管理者（`ADMIN_EMAILS`）のみが見られる。画面の内容を、チャット・報告に貼らない。ページ内のリンクはない（URLを直接開く）
- `ADMIN_EMAILS` は、アプリにログインするメールで書く（Drive のアカウントとは限らない）

- 会員用と管理者用で、ログイン情報（Supabase のセッション）は共通。管理者用ログインで、`ADMIN_EMAILS` 以外のアカウントを使うと、ログイン直後にログアウトされ、「管理者の権限がありません」と出る
- `/api/admin/*` は、middleware ではログインなしで通す。各ハンドラーで、管理者かどうかを確認する（新しい `/api/admin/*` を足すときは、必ず確認を入れる）

## Hooks（失敗時の動作）
- キー未設定、または Supabase に接続できない場合は、ページ上に理由を表示する。他のページには影響しない

## 完了条件（証拠）
- 管理者のメールでログインして `/admin/members` を開くと、件数が表示される
- 管理者でないメールでは、管理者用ログインで拒否される（会員用ログインでログインした状態で `/admin/members` を開くと「権限がありません」）
- 未ログインで `/admin/members` を開くと、`/admin/login` に転送される
- 件数が、Supabase の Authentication → Users の件数と一致する
