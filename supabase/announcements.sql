-- お知らせ（ホーム・お知らせ一覧に表示）。Supabase の SQL Editor で、1回だけ実行する。何度実行しても安全。
-- 読む：ログイン中の会員なら、公開中のものだけ。書く：管理者ページ経由（サービス側の権限）だけ。
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  published_at date not null default current_date,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists announcements_published_at_idx on public.announcements (published_at desc);

alter table public.announcements enable row level security;

drop policy if exists "announcements_select_published" on public.announcements;
create policy "announcements_select_published" on public.announcements
  for select to authenticated using (published = true);

-- 最初のお知らせ（まだ何も入っていないときだけ）
insert into public.announcements (title, body, published_at)
select
  '「データ管理（園の情報）」を追加しました',
  '園の指示・ファイル・メモリ・フォルダを登録すると、その園のチャットだけに反映されます。左のメニューの「データ管理（園の情報）」からお使いください。',
  date '2026-12-09'
where not exists (select 1 from public.announcements);
