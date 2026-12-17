-- 서울 실시간 도시데이터 캐시 (서버 함수 citylive 전용, 앱은 함수를 통해서만 읽음)
create table if not exists public.app_secret (
  name text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.app_secret enable row level security;
revoke all on public.app_secret from anon, authenticated;

create table if not exists public.city_live (
  code text primary key,
  area text,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.city_live enable row level security;
revoke all on public.city_live from anon, authenticated;

create table if not exists public.city_live_meta (
  id int primary key default 1 check (id = 1),
  refreshed_at timestamptz,
  refreshing_at timestamptz,
  backoff_until timestamptz,
  last_error text,
  sample jsonb
);
alter table public.city_live_meta enable row level security;
revoke all on public.city_live_meta from anon, authenticated;
insert into public.city_live_meta (id) values (1) on conflict do nothing;
