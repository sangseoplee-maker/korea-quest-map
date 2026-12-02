-- 아이디·비밀번호 가입 (이메일 인증 없음): 가입은 Edge Function 'signup'이 관리자 권한으로 계정을 만듦
-- 아이디 → 메일이 가지 않는 내부 주소(아이디@id.seoulquest.app). 가입 때 로컬/관광객, 여행 취향, 위치 설정을 받음.
alter table public.profiles add column if not exists username text;
create unique index if not exists profiles_username_key on public.profiles (lower(username));
alter table public.profiles add column if not exists resident text check (resident in ('local', 'visitor'));
alter table public.profiles add column if not exists prefs jsonb not null default '{}';

-- 같은 IP 가입 시도 기록 (1시간 5번 제한)
create table if not exists public.signup_attempts (
  id bigint generated always as identity primary key,
  ip text not null,
  ok boolean not null default false,
  at timestamptz not null default now()
);
create index if not exists signup_attempts_ip_idx on public.signup_attempts (ip, at desc);
alter table public.signup_attempts enable row level security;

-- 아이디는 가입 뒤 본인이 바꿀 수 없음
create or replace function public.profiles_guard_username() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.username is distinct from old.username and auth.uid() is not null then
    raise exception 'username_fixed';
  end if;
  return new;
end $$;
create trigger profiles_guard_username before update on public.profiles
  for each row execute function public.profiles_guard_username();
revoke all on function public.profiles_guard_username from public, anon, authenticated;

create or replace function public.username_available(p_username text) returns boolean
language sql security definer stable set search_path = public as $$
  select p_username ~ '^[a-z0-9_]{4,20}$'
     and not exists (select 1 from profiles where lower(username) = lower(p_username))
$$;
revoke all on function public.username_available from public;
grant execute on function public.username_available to anon, authenticated;
