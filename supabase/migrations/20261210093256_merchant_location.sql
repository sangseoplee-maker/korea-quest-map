-- 가맹점 위치 정확도: 업종 추가, 위치 근거 기록, 승인된 가게의 위치 변경은 '요청'으로 받아 관리자가 확인

alter table public.merchants drop constraint if exists merchants_category_check;
alter table public.merchants add constraint merchants_category_check
  check (category in ('beauty','salon','restaurant','cafe','bar','shop','market','supermarket','mall','dutyfree',
                      'lodging','experience','photo','rental','pharmacy','hospital','other'));

-- loc_info: 사장님이 핀을 찍은 방법 {src: pin|gps|link, gps_acc, in_building, geo_dist, geo_q}
-- loc_req : 승인된 가게가 위치를 바꾸려 할 때 {lat, lon, area, info, at} (관리자가 확인 후 반영)
alter table public.merchants add column if not exists loc_info jsonb;
alter table public.merchants add column if not exists loc_req jsonb;
alter table public.merchants add column if not exists loc_checked_at timestamptz;

create or replace function public.merchants_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then -- 서비스 키(서버)·관리자는 통과
    if tg_op = 'INSERT' then
      new.owner := auth.uid();
      new.status := 'pending';
      new.reject_reason := null; new.reviewed_at := null; new.biz_check := null;
      new.loc_req := null; new.loc_checked_at := null;
    else
      new.owner := old.owner; new.status := old.status; new.reject_reason := old.reject_reason;
      new.reviewed_at := old.reviewed_at; new.biz_check := old.biz_check; new.loc_checked_at := old.loc_checked_at;
      new.loc_req := old.loc_req;
      -- 승인된 가게가 위치를 옮기면 지도는 그대로 두고 '위치 변경 요청'으로 받음
      if old.status = 'approved' and (abs(new.lat - old.lat) > 0.0000005 or abs(new.lon - old.lon) > 0.0000005) then
        new.loc_req := jsonb_build_object('lat', new.lat, 'lon', new.lon, 'area', new.area, 'info', new.loc_info, 'at', now());
        new.lat := old.lat; new.lon := old.lon; new.area := old.area; new.loc_info := old.loc_info;
      end if;
      -- 사업자번호·업종이 바뀌면 다시 심사
      if new.biz_no <> old.biz_no or new.category <> old.category then new.status := 'pending'; end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke all on function public.merchants_guard from public, anon, authenticated;

-- 심사: 관리자가 지도에서 핀을 바로잡은 좌표를 함께 넘길 수 있음
drop function if exists public.review_merchant(uuid, boolean, text);
create or replace function public.review_merchant(p_id uuid, p_approve boolean, p_reason text default null,
  p_lat double precision default null, p_lon double precision default null, p_area text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  if p_approve and (p_lat is null or p_area is null) then raise exception '위치를 확인한 뒤 승인해 주세요'; end if;
  update merchants set status = case when p_approve then 'approved' else 'rejected' end,
    reject_reason = case when p_approve then null else p_reason end, reviewed_at = now(),
    lat = coalesce(p_lat, lat), lon = coalesce(p_lon, lon), area = case when p_approve then p_area else area end,
    loc_checked_at = case when p_approve then now() else loc_checked_at end,
    loc_req = case when p_approve then null else loc_req end
  where id = p_id;
end $$;

-- 위치 변경 요청 처리 (승인 시 관리자가 고친 좌표로)
create or replace function public.review_location(p_id uuid, p_ok boolean,
  p_lat double precision default null, p_lon double precision default null, p_area text default null) returns void
language plpgsql security definer set search_path = public as $$
declare m merchants;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  select * into m from merchants where id = p_id;
  if m.loc_req is null then return; end if;
  if p_ok then
    if p_lat is null or p_area is null then raise exception '위치를 확인해 주세요'; end if;
    update merchants set lat = p_lat, lon = p_lon, area = p_area, loc_info = m.loc_req->'info',
      loc_req = null, loc_checked_at = now() where id = p_id;
  else
    update merchants set loc_req = null where id = p_id;
  end if;
end $$;

revoke all on function public.review_merchant(uuid, boolean, text, double precision, double precision, text) from public, anon;
grant execute on function public.review_merchant(uuid, boolean, text, double precision, double precision, text) to authenticated;
revoke all on function public.review_location(uuid, boolean, double precision, double precision, text) from public, anon;
grant execute on function public.review_location(uuid, boolean, double precision, double precision, text) to authenticated;

-- 관리자 대시보드: 위치 변경 요청 수
create or replace function public.admin_stats() returns jsonb
language plpgsql security definer stable set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'users', (select count(*) from auth.users),
    'subs_info', (select count(*) from push_subs where info),
    'subs_ads', (select count(*) from push_subs where ads),
    'merchants_pending', (select count(*) from merchants where status = 'pending'),
    'merchants_approved', (select count(*) from merchants where status = 'approved'),
    'locations_pending', (select count(*) from merchants where loc_req is not null),
    'coupons_pending', (select count(*) from coupons where status = 'pending'),
    'presence_now', (select count(*) from presence where updated_at > now() - interval '10 minutes')
  );
end $$;
