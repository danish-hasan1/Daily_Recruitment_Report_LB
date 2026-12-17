-- Run once in the Supabase SQL Editor of project gmkwhowckadmkcpziexz
create table public.app_secret (id int primary key check (id=1), token_hash text not null);
create table public.snapshot (id int primary key check (id=1), payload jsonb not null, published_at timestamptz not null default now());
alter table public.app_secret enable row level security;
alter table public.snapshot enable row level security;
revoke all on public.app_secret from anon, authenticated;
revoke all on public.snapshot from anon, authenticated;
insert into public.app_secret values (1, '3eb79191c53061644acae3a57a1cbcb0fb2cea668b952d08b6d9503744833ad6');

create or replace function public.get_snapshot(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare h text; r jsonb;
begin
  select token_hash into h from public.app_secret where id=1;
  if encode(sha256(convert_to(coalesce(p_token,''),'utf8')),'hex') <> h then raise exception 'forbidden'; end if;
  select jsonb_build_object('payload',payload,'published_at',published_at) into r from public.snapshot where id=1;
  return r;
end $$;

create or replace function public.publish_snapshot(p_token text, p_payload jsonb) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare h text; t timestamptz := now();
begin
  select token_hash into h from public.app_secret where id=1;
  if encode(sha256(convert_to(coalesce(p_token,''),'utf8')),'hex') <> h then raise exception 'forbidden'; end if;
  insert into public.snapshot(id,payload,published_at) values (1,p_payload,t)
  on conflict (id) do update set payload=excluded.payload, published_at=excluded.published_at;
  return t;
end $$;
grant execute on function public.get_snapshot(text), public.publish_snapshot(text,jsonb) to anon;
