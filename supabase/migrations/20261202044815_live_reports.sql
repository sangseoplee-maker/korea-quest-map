-- 지금 여기 제보: 그 자리에 있는 여행자가 버스킹·즉석공연·팝업·붐빔·영업 상태를 알림
-- 위치는 약 20m 칸으로 맞추고, 제보자는 지도에 드러내지 않음 (익명). 시간이 지나면 저절로 사라짐.
-- 다른 사람이 "아직 해요 👍 / 끝났어요 👎"로 확인. 👎가 2개 이상이고 👍보다 많으면 내려감.
-- 경험치(XP)는 서버가 정해서 기록 → 같은 기기에서는 다시 열어도 그대로.

create table if not exists public.report_devices (
  device_id uuid primary key,
  secret_hash text not null,
  created_at timestamptz not null default now()
);
alter table public.report_devices enable row level security;

create table if not exists public.live_reports (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('busking', 'popup', 'crowd', 'status')),
  area text not null,
  lat double precision not null,
  lon double precision not null,
  place_id text check (char_length(place_id) <= 80),
  detail jsonb not null default '{}',
  device_id uuid not null,
  xp int not null default 0,
  up int not null default 0,
  down int not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists live_reports_area_idx on public.live_reports (area, expires_at desc);
create index if not exists live_reports_device_idx on public.live_reports (device_id, created_at desc);
alter table public.live_reports enable row level security;

create table if not exists public.report_votes (
  report_id bigint not null references public.live_reports (id) on delete cascade,
  device_id uuid not null,
  vote smallint not null check (vote in (-1, 1)),
  xp int not null default 0,
  created_at timestamptz not null default now(),
  primary key (report_id, device_id)
);
alter table public.report_votes enable row level security;

-- 기기 확인: 처음이면 등록, 다음부터는 비밀값이 같아야 함
create or replace function public.report_device_ok(p_device uuid, p_secret text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare h text;
begin
  if p_device is null or p_secret is null or length(p_secret) < 32 then return false; end if;
  h := encode(extensions.digest(p_secret, 'sha256'), 'hex');
  insert into report_devices (device_id, secret_hash) values (p_device, h) on conflict (device_id) do nothing;
  return exists (select 1 from report_devices where device_id = p_device and secret_hash = h);
end $$;

-- 제보하기 → (제보 번호, 받은 XP, 이미 누가 올린 것과 합쳐졌는지)
create or replace function public.submit_report(p_device uuid, p_secret text, p_kind text, p_area text,
  p_lat double precision, p_lon double precision, p_place text, p_detail jsonb)
returns table (id bigint, xp int, merged boolean)
language plpgsql security definer set search_path = public, extensions as $$
declare n int; la double precision; lo double precision; dup live_reports; ttl interval; gain int; d jsonb; rid bigint;
begin
  if not report_device_ok(p_device, p_secret) then raise exception 'invalid'; end if;
  if p_kind not in ('busking', 'popup', 'crowd', 'status') then raise exception 'invalid'; end if;
  if p_lat not between 37.40 and 37.72 or p_lon not between 126.76 and 127.19 then raise exception 'outside'; end if;
  if p_detail is null or length(p_detail::text) > 400 then raise exception 'invalid'; end if;
  select count(*) into n from live_reports r where r.device_id = p_device and r.created_at > now() - interval '1 hour';
  if n >= 8 then raise exception 'slowdown'; end if;
  -- 내용 정리: 짧은 글만
  d := jsonb_strip_nulls(jsonb_build_object(
    'genre', left(p_detail->>'genre', 20),
    'text', left(p_detail->>'text', 60),
    'level', case when (p_detail->>'level') ~ '^[0-3]$' then (p_detail->>'level')::int end,
    'wait', case when (p_detail->>'wait') ~ '^[0-9]{1,3}$' then least((p_detail->>'wait')::int, 180) end,
    'open', case when p_detail ? 'open' then (p_detail->>'open')::boolean end,
    'ends', case when (p_detail->>'ends') ~ '^\d{4}-\d{2}-\d{2}$' then p_detail->>'ends' end
  ));
  la := round(p_lat / 0.0002) * 0.0002;
  lo := round(p_lon / 0.00025) * 0.00025;
  -- 60m 안에 같은 종류가 이미 살아 있으면 새로 만들지 않고 "확인"으로 합침
  select * into dup from live_reports r
    where r.kind = p_kind and r.area = p_area and r.expires_at > now() and approx_m(r.lat, r.lon, la, lo) < 60
    order by r.created_at desc limit 1;
  if found then
    if dup.device_id = p_device or exists (select 1 from report_votes v where v.report_id = dup.id and v.device_id = p_device) then
      raise exception 'already';
    end if;
    insert into report_votes (report_id, device_id, vote, xp) values (dup.id, p_device, 1, 10);
    update live_reports r set up = r.up + 1,
      detail = case when p_kind in ('crowd', 'status') then d else r.detail end,
      expires_at = case when p_kind = 'busking' then least(greatest(r.expires_at, now() + interval '45 minutes'), r.created_at + interval '5 hours')
                        when p_kind in ('crowd', 'status') then now() + case when p_kind = 'crowd' then interval '45 minutes' else interval '6 hours' end
                        else r.expires_at end
      where r.id = dup.id;
    return query select dup.id, 10, true;
    return;
  end if;
  ttl := case p_kind when 'busking' then interval '60 minutes' when 'crowd' then interval '45 minutes'
                     when 'status' then interval '6 hours' else interval '3 days' end;
  if p_kind = 'popup' and d ? 'ends' then
    ttl := least(greatest((d->>'ends')::date + 1 - now()::date, 1), 30) * interval '1 day';
  end if;
  gain := case p_kind when 'busking' then 50 when 'popup' then 30 when 'crowd' then 15 else 10 end;
  insert into live_reports (kind, area, lat, lon, place_id, detail, device_id, xp, expires_at)
    values (p_kind, p_area, la, lo, nullif(left(p_place, 80), ''), d, p_device, gain, now() + ttl)
    returning live_reports.id into rid;
  return query select rid, gain, false;
end $$;

-- 이 지역에서 지금 살아 있는 제보 (제보자는 드러내지 않음)
create or replace function public.live_reports_in(p_area text)
returns table (id bigint, kind text, lat double precision, lon double precision, place_id text, detail jsonb,
  up int, down int, created_at timestamptz, expires_at timestamptz)
language sql security definer stable set search_path = public as $$
  select r.id, r.kind, r.lat, r.lon, r.place_id, r.detail, r.up, r.down, r.created_at, r.expires_at
  from live_reports r
  where r.area = p_area and r.expires_at > now() and not (r.down >= 2 and r.down > r.up)
  order by r.created_at desc
  limit 120
$$;

-- 확인하기: 👍 아직 해요 / 👎 끝났어요. 300m 안에 있어야 함. 확인한 사람 +5 XP
create or replace function public.vote_report(p_id bigint, p_device uuid, p_secret text, p_vote int,
  p_lat double precision, p_lon double precision)
returns int
language plpgsql security definer set search_path = public as $$
declare r live_reports;
begin
  if not report_device_ok(p_device, p_secret) then raise exception 'invalid'; end if;
  if p_vote not in (-1, 1) then raise exception 'invalid'; end if;
  select * into r from live_reports where id = p_id for update;
  if not found or r.expires_at < now() then raise exception 'gone'; end if;
  if r.device_id = p_device then raise exception 'own'; end if;
  if approx_m(r.lat, r.lon, p_lat, p_lon) > 300 then raise exception 'far'; end if;
  if exists (select 1 from report_votes where report_id = r.id and device_id = p_device) then raise exception 'already'; end if;
  insert into report_votes (report_id, device_id, vote, xp) values (r.id, p_device, p_vote, 5);
  if p_vote = 1 then
    update live_reports set up = up + 1,
      expires_at = case when kind = 'busking' then least(greatest(expires_at, now() + interval '30 minutes'), created_at + interval '5 hours') else expires_at end
      where id = r.id;
  else
    update live_reports set down = down + 1,
      expires_at = case when down + 1 >= 2 and down + 1 > up then now() else expires_at end
      where id = r.id;
  end if;
  return 5;
end $$;

-- 이 기기가 제보·확인으로 받은 XP 합계
create or replace function public.my_report_xp(p_device uuid, p_secret text) returns int
language plpgsql security definer stable set search_path = public, extensions as $$
begin
  if not exists (select 1 from report_devices where device_id = p_device
                 and secret_hash = encode(extensions.digest(p_secret, 'sha256'), 'hex')) then return 0; end if;
  return coalesce((select sum(r.xp) from live_reports r where r.device_id = p_device), 0)
       + coalesce((select sum(v.xp) from report_votes v where v.device_id = p_device), 0);
end $$;

revoke all on function public.report_device_ok from public, anon, authenticated;
revoke all on function public.submit_report, public.live_reports_in, public.vote_report, public.my_report_xp from public;
grant execute on function public.submit_report, public.live_reports_in, public.vote_report, public.my_report_xp to anon, authenticated;
