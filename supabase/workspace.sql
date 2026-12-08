-- データ管理スペース用のテーブル（園ごと。本人だけが読み書きできる）
-- Supabase の SQL Editor に貼って、1回だけ実行する。何度実行しても安全。
create table if not exists public.ws_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('instruction', 'file', 'memory', 'folder')),
  title text not null default '',
  content text not null default '',
  folder_id uuid references public.ws_items(id) on delete set null,
  enabled boolean not null default true,
  size integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ws_items_user_kind_idx on public.ws_items (user_id, kind);

alter table public.ws_items enable row level security;

drop policy if exists "ws_items_select_own" on public.ws_items;
drop policy if exists "ws_items_insert_own" on public.ws_items;
drop policy if exists "ws_items_update_own" on public.ws_items;
drop policy if exists "ws_items_delete_own" on public.ws_items;

create policy "ws_items_select_own" on public.ws_items for select using (auth.uid() = user_id);
create policy "ws_items_insert_own" on public.ws_items for insert with check (auth.uid() = user_id);
create policy "ws_items_update_own" on public.ws_items for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "ws_items_delete_own" on public.ws_items for delete using (auth.uid() = user_id);
