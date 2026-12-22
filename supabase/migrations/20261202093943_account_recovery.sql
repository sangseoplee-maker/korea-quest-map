-- 복구 이메일·비밀번호 찾기 (Edge Function 'recovery'만 읽고 씀)
-- 인증한 주소로만 재설정 코드를 보냄. 코드는 해시로만, 15분 유효, 5번 틀리면 무효.
create table if not exists public.account_recovery (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text check (email is null or (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  verified_at timestamptz,
  code_hash text,
  code_purpose text check (code_purpose in ('verify', 'reset')),
  code_expires timestamptz,
  code_tries int not null default 0,
  last_sent_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.account_recovery enable row level security;
revoke all on public.account_recovery from anon, authenticated;

create table if not exists public.recovery_attempts (
  id bigint generated always as identity primary key,
  ip text not null,
  kind text not null,
  at timestamptz not null default now()
);
create index if not exists recovery_attempts_ip_idx on public.recovery_attempts (ip, at desc);
alter table public.recovery_attempts enable row level security;
revoke all on public.recovery_attempts from anon, authenticated;
