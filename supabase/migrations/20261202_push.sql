-- 알림: 정보성(우리가 만든 소식)과 광고성(가맹점 쿠폰·광고)을 완전히 나눠 각각 동의받음.
-- 광고 동의 시각은 법적 증빙으로 남김 (정보통신망법 제50조: 사전 동의, 야간 별도 동의, 수신 거부).
create table if not exists public.push_subs (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  device_id uuid not null,
  secret_hash text not null,
  user_id uuid references auth.users (id) on delete set null,
  lang text not null default 'en',
  area text,                       -- 마지막으로 연 지역(동네 단위). 정확한 위치는 저장 안 함
  info boolean not null default true,
  ads boolean not null default false,
  ads_night boolean not null default false,
  info_consent_at timestamptz,
  ads_consent_at timestamptz,      -- 광고 수신 동의 시각
  ads_night_consent_at timestamptz,
  ads_revoked_at timestamptz,      -- 광고 수신 거부 시각
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists push_subs_area on public.push_subs (area);
alter table public.push_subs enable row level security;
revoke all on public.push_subs from anon, authenticated;

-- 보낼 알림 (정보 kind='info' 는 운영자만, 광고 kind='ad' 는 승인된 가맹점이 만들고 운영자 승인 후 발송)
create table if not exists public.notices (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('info', 'ad')),
  area text,                       -- null 이면 서울 전체
  title jsonb not null,            -- {ko,en,zh,ja}
  body jsonb not null,
  url text,
  merchant_id uuid,
  status text not null default 'draft' check (status in ('draft', 'approved', 'sent', 'rejected')),
  send_after timestamptz not null default now(),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  sent_count int not null default 0
);
alter table public.notices enable row level security;
revoke all on public.notices from anon, authenticated;
-- 앱 안 알림함: 보낸 알림은 누구나 읽기 가능 (아이폰처럼 푸시가 안 되는 경우 대비)
create policy "notices: read sent" on public.notices for select to anon, authenticated using (status = 'sent');
grant select on public.notices to anon, authenticated;

-- 발송 설정 (VAPID 키는 Edge Function이 처음 실행될 때 스스로 만들어 여기 저장. 밖에서는 못 읽음)
create table if not exists public.push_config (k text primary key, v text not null);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;

create or replace function public.vapid_public_key() returns text
language sql security definer stable set search_path = public as $$ select v from push_config where k = 'vapid_public' $$;

-- 구독 저장·변경 (기기 비밀값으로 본인 확인)
create or replace function public.save_push_sub(
  p_endpoint text, p_p256dh text, p_auth text, p_device uuid, p_secret text, p_lang text, p_area text,
  p_info boolean, p_ads boolean, p_ads_night boolean
) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  h text := encode(extensions.digest(p_secret, 'sha256'), 'hex');
  cur push_subs;
begin
  if length(p_secret) < 32 or length(p_endpoint) > 1000 or p_endpoint not like 'https://%' then raise exception 'invalid'; end if;
  select * into cur from push_subs where endpoint = p_endpoint;
  if found and cur.secret_hash <> h then raise exception 'forbidden'; end if;
  insert into push_subs as s (endpoint, p256dh, auth, device_id, secret_hash, user_id, lang, area, info, ads, ads_night,
    info_consent_at, ads_consent_at, ads_night_consent_at)
  values (p_endpoint, p_p256dh, p_auth, p_device, h, auth.uid(), left(p_lang, 5), left(p_area, 32), p_info, p_ads, p_ads and p_ads_night,
    case when p_info then now() end, case when p_ads then now() end, case when p_ads and p_ads_night then now() end)
  on conflict (endpoint) do update set
    p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang, area = coalesce(excluded.area, s.area),
    user_id = coalesce(auth.uid(), s.user_id),
    info = excluded.info,
    info_consent_at = case when excluded.info and not s.info then now() else s.info_consent_at end,
    ads = excluded.ads,
    ads_consent_at = case when excluded.ads and not s.ads then now() else s.ads_consent_at end,
    ads_revoked_at = case when not excluded.ads and s.ads then now() else s.ads_revoked_at end,
    ads_night = excluded.ads_night,
    ads_night_consent_at = case when excluded.ads_night and not s.ads_night then now() else s.ads_night_consent_at end,
    updated_at = now();
end $$;

create or replace function public.delete_push_sub(p_endpoint text, p_secret text) returns void
language sql security definer set search_path = public, extensions as $$
  delete from push_subs where endpoint = p_endpoint and secret_hash = encode(extensions.digest(p_secret, 'sha256'), 'hex');
$$;

revoke all on function public.vapid_public_key, public.save_push_sub, public.delete_push_sub from public;
grant execute on function public.vapid_public_key, public.save_push_sub, public.delete_push_sub to anon, authenticated;
