-- 가맹점: 내 주변 사람 수(동네 격자, 익명 집계)와 반경 지정 쿠폰 알림
-- 위치 사용은 광고 알림에 동의한 사람의 "약 500m 격자"만. 3명 미만인 칸은 숫자를 숨김.
alter table public.push_subs add column if not exists cell_lat double precision;
alter table public.push_subs add column if not exists cell_lon double precision;
alter table public.push_subs add column if not exists cell_at timestamptz;
alter table public.push_subs add column if not exists ads_day date;
alter table public.push_subs add column if not exists ads_count int not null default 0;
create index if not exists push_subs_cell on public.push_subs (cell_at) where ads;

alter table public.notices add column if not exists center_lat double precision;
alter table public.notices add column if not exists center_lon double precision;
alter table public.notices add column if not exists radius_m int;
alter table public.notices add column if not exists coupon_id bigint;

alter table public.coupons add column if not exists radius_m int not null default 1000 check (radius_m in (500, 1000, 2000));
alter table public.coupons add column if not exists views int not null default 0;
alter table public.coupons add column if not exists opens int not null default 0;

-- 대략 거리(m)
create or replace function public.approx_m(a_lat double precision, a_lon double precision, b_lat double precision, b_lon double precision)
returns double precision language sql immutable set search_path = '' as $$
  select sqrt(power((a_lat - b_lat) * 110540, 2) + power((a_lon - b_lon) * 88300, 2))
$$;

-- 광고 동의자의 동네 위치 갱신 (서버에서 격자로 뭉갬)
create or replace function public.update_push_cell(p_endpoint text, p_secret text, p_lat double precision, p_lon double precision) returns void
language sql security definer set search_path = public, extensions as $$
  update push_subs set cell_lat = presence_snap(p_lat, 0.0045), cell_lon = presence_snap(p_lon, 0.0057), cell_at = now()
  where endpoint = p_endpoint and ads and secret_hash = encode(extensions.digest(p_secret, 'sha256'), 'hex')
    and p_lat between 33 and 39 and p_lon between 124 and 132;
$$;

-- 가게 주변 2km 격자별 인원 (가게 주인·관리자만). 3명 미만은 -1(=1~2명)로
create or replace function public.merchant_crowd(p_merchant uuid)
returns table (lat double precision, lon double precision, sharing int, reachable int)
language plpgsql security definer stable set search_path = public as $$
declare m merchants;
begin
  select * into m from merchants where id = p_merchant;
  if not found or (m.owner <> auth.uid() and not is_admin()) or m.status <> 'approved' then raise exception 'forbidden'; end if;
  return query
  with cells as (
    select p.lat, p.lon, 1 as s, 0 as r from presence p where p.updated_at > now() - interval '10 minutes'
    union all
    select s.cell_lat, s.cell_lon, 0, 1 from push_subs s where s.ads and s.cell_at > now() - interval '2 hours' and s.cell_lat is not null
  ), agg as (
    select c.lat, c.lon, sum(c.s)::int as sh, sum(c.r)::int as rc from cells c
    where approx_m(c.lat, c.lon, m.lat, m.lon) < 2300 group by c.lat, c.lon
  )
  select a.lat, a.lon, case when a.sh >= 3 then a.sh when a.sh > 0 then -1 else 0 end,
         case when a.rc >= 3 then a.rc when a.rc > 0 then -1 else 0 end
  from agg a;
end $$;

-- 쿠폰 알림을 보내면 몇 명쯤 받을지 (3명 미만이면 0으로)
create or replace function public.reach_estimate(p_merchant uuid, p_radius int) returns int
language plpgsql security definer stable set search_path = public as $$
declare m merchants; n int;
begin
  select * into m from merchants where id = p_merchant;
  if not found or (m.owner <> auth.uid() and not is_admin()) then raise exception 'forbidden'; end if;
  select count(*) into n from push_subs s where s.ads and s.cell_at > now() - interval '2 hours'
    and approx_m(s.cell_lat, s.cell_lon, m.lat, m.lon) <= p_radius + 250;
  return case when n >= 3 then n else 0 end;
end $$;

-- 쿠폰 노출·알림 열람 수 (가게 통계용)
create or replace function public.coupon_seen(p_id bigint, p_open boolean default false) returns void
language sql security definer set search_path = public as $$
  update coupons set views = views + case when p_open then 0 else 1 end, opens = opens + case when p_open then 1 else 0 end
  where id = p_id and status = 'approved';
$$;

-- 쿠폰 승인: 반경 알림 만들기. 가게당 하루 1번만 (넘치면 다음 날로 미룸)
create or replace function public.review_coupon(p_id bigint, p_approve boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
declare c coupons; m merchants; last_at timestamptz;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  update coupons set status = case when p_approve then 'approved' else 'rejected' end,
    reject_reason = case when p_approve then null else p_reason end where id = p_id returning * into c;
  if p_approve and c.want_push then
    select * into m from merchants where id = c.merchant_id;
    if ads_allowed(m.category) then
      select max(send_after) into last_at from notices where merchant_id = m.id and kind = 'ad' and status <> 'rejected';
      insert into notices (kind, area, title, body, merchant_id, coupon_id, center_lat, center_lon, radius_m, status, send_after, url)
      values ('ad', m.area, c.title, c.body, m.id, c.id, m.lat, m.lon, c.radius_m, 'approved',
        greatest(now(), coalesce(last_at + interval '24 hours', now())),
        'https://sangseoplee-maker.github.io/korea-quest-map/?area=' || coalesce(m.area, '') || '&shop=m-' || m.id || '&c=' || c.id);
    end if;
  end if;
end $$;

-- 발송기에서 쓰는 대상 고르기 (반경 + 하루 3건 상한)
create or replace function public.ad_targets(p_notice bigint)
returns table (endpoint text, p256dh text, auth text, lang text)
language plpgsql security definer stable set search_path = public as $$
declare n notices;
begin
  select * into n from notices where id = p_notice;
  return query select s.endpoint, s.p256dh, s.auth, s.lang from push_subs s
  where s.ads
    and (s.ads_day is distinct from (now() at time zone 'Asia/Seoul')::date or s.ads_count < 3)
    and (
      (n.center_lat is not null and s.cell_at > now() - interval '2 hours' and approx_m(s.cell_lat, s.cell_lon, n.center_lat, n.center_lon) <= coalesce(n.radius_m, 1000) + 250)
      or (n.center_lat is null and (n.area is null or s.area = n.area))
    )
  limit 5000;
end $$;

create or replace function public.ad_sent(p_endpoints text[]) returns void
language sql security definer set search_path = public as $$
  update push_subs set
    ads_count = case when ads_day = (now() at time zone 'Asia/Seoul')::date then ads_count + 1 else 1 end,
    ads_day = (now() at time zone 'Asia/Seoul')::date
  where endpoint = any(p_endpoints);
$$;

revoke all on function public.update_push_cell, public.merchant_crowd, public.reach_estimate, public.coupon_seen,
  public.ad_targets, public.ad_sent, public.approx_m from public, anon, authenticated;
grant execute on function public.update_push_cell, public.coupon_seen to anon, authenticated;
grant execute on function public.merchant_crowd, public.reach_estimate to authenticated;
grant execute on function public.approx_m to anon, authenticated;
grant execute on function public.ad_targets, public.ad_sent to service_role;

-- 업종에 재래시장 점포·수퍼마켓 추가
alter table public.merchants drop constraint if exists merchants_category_check;
alter table public.merchants add constraint merchants_category_check
  check (category in ('beauty','restaurant','cafe','shop','market','supermarket','mall','dutyfree','lodging','experience','pharmacy','hospital','other'));
