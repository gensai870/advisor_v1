-- 新規登録の招待コードを、サーバー側（データベース）で確認する
-- Supabase の SQL Editor に貼って、1回だけ実行する。何度実行しても安全。
-- 実行後：Authentication > Hooks で「Before User Created」に public.hook_require_invite_code を設定する。
-- 招待コード自体はこのファイルに書かない（公開リポジトリのため）。最後のコメントの insert 文で、SQL Editor から登録する。

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.invite_codes (
  code text primary key,
  active boolean not null default true,
  note text not null default '',
  created_at timestamptz not null default now()
);
revoke all on private.invite_codes from public, anon, authenticated;

-- 画面の事前確認用。サーバー（service_role）からだけ呼べる
create or replace function public.check_invite_code(input text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.invite_codes
    where active and code = btrim(coalesce(input, ''))
  );
$$;
revoke execute on function public.check_invite_code(text) from public, anon, authenticated;
grant execute on function public.check_invite_code(text) to service_role;

-- Before User Created フック。招待コードが有効でなければ、アカウントを作らない
-- （画面を通さずに Supabase の API を直接呼んだ場合も、ここで止まる）
create or replace function public.hook_require_invite_code(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  given text := btrim(coalesce(event->'user'->'user_metadata'->>'invite_code', ''));
begin
  if given <> '' and exists (select 1 from private.invite_codes where active and code = given) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object(
    'error', jsonb_build_object('http_code', 403, 'message', 'invalid_invite_code')
  );
end;
$$;
grant usage on schema private to supabase_auth_admin;
grant select on private.invite_codes to supabase_auth_admin;
grant execute on function public.hook_require_invite_code(jsonb) to supabase_auth_admin;
revoke execute on function public.hook_require_invite_code(jsonb) from public, anon, authenticated;

-- 招待コードの登録・入れ替え（SQL Editor で、値を書き換えて実行する）
-- insert into private.invite_codes (code, note) values ('ここに新しい招待コード', '2027年度') on conflict (code) do update set active = true;
-- 古いコードを止める： update private.invite_codes set active = false where code = '古いコード';
