-- 가맹점(소상공인·기업)과 쿠폰, 관리자.
-- 흐름: 가입 신청(pending) → 관리자 승인(approved) → 지도에 표시·쿠폰 등록 → 쿠폰도 관리자 승인 → (광고 알림 요청 시) 광고 알림 발송
-- 병원·약국(hospital, pharmacy)은 위치만 표시하고 쿠폰·광고는 못 올림.

create table if not exists public.admins (user_id uuid primary key references auth.users (id) on delete cascade);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from admins where user_id = (select auth.uid()))
$$;
grant execute on function public.is_admin() to authenticated;

create table if not exists public.merchants (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  biz_no text not null check (biz_no ~ '^[0-9]{10}$'),
  biz_name text not null check (char_length(biz_name) <= 60),
  category text not null check (category in ('beauty','restaurant','cafe','shop','mall','dutyfree','lodging','experience','pharmacy','hospital','other')),
  name jsonb not null default '{}'::jsonb,      -- {ko,en,zh,ja} 표시 이름
  description jsonb not null default '{}'::jsonb,
  address text check (char_length(address) <= 200),
  phone text check (char_length(phone) <= 30),
  lat double precision not null check (lat between 33 and 39),
  lon double precision not null check (lon between 124 and 132),
  area text,                                      -- 지도 지역 id
  biz_check jsonb,                                -- 국세청 사업자 상태조회 결과
  status text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
  reject_reason text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists merchants_area on public.merchants (area, status);
alter table public.merchants enable row level security;

-- 광고 가능한 업종인지
create or replace function public.ads_allowed(cat text) returns boolean
language sql immutable set search_path = '' as $$ select cat not in ('pharmacy', 'hospital') $$;

-- 사장님이 고칠 수 없는 칸은 지키기 (상태·심사 결과는 관리자만)
create or replace function public.merchants_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then -- 서비스 키(서버)·관리자는 통과
    if tg_op = 'INSERT' then
      new.owner := auth.uid();
      new.status := 'pending';
      new.reject_reason := null; new.reviewed_at := null; new.biz_check := null;
    else
      new.owner := old.owner; new.status := old.status; new.reject_reason := old.reject_reason;
      new.reviewed_at := old.reviewed_at; new.biz_check := old.biz_check;
      -- 사업자번호·업종이 바뀌면 다시 심사
      if new.biz_no <> old.biz_no or new.category <> old.category then new.status := 'pending'; end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger merchants_guard before insert or update on public.merchants for each row execute function public.merchants_guard();

create policy "merchants: owner read" on public.merchants for select to authenticated using (owner = (select auth.uid()) or (select public.is_admin()));
create policy "merchants: owner insert" on public.merchants for insert to authenticated with check (owner = (select auth.uid()));
create policy "merchants: owner update" on public.merchants for update to authenticated using (owner = (select auth.uid()) or (select public.is_admin()));
create policy "merchants: admin delete" on public.merchants for delete to authenticated using (owner = (select auth.uid()) or (select public.is_admin()));
grant select, insert, update, delete on public.merchants to authenticated;

-- 지도에 보이는 가맹점 (승인된 곳, 공개 칸만)
create or replace view public.public_merchants with (security_invoker = false) as
  select id, category, name, description, address, phone, lat, lon, area, public.ads_allowed(category) as ads_ok
  from public.merchants where status = 'approved';
grant select on public.public_merchants to anon, authenticated;

create table if not exists public.coupons (
  id bigint generated always as identity primary key,
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  title jsonb not null,                -- {ko,en,zh,ja}
  body jsonb not null default '{}'::jsonb,
  valid_from date not null default current_date,
  valid_to date not null,
  want_push boolean not null default false,   -- 광고 알림으로도 보내 달라는 요청
  status text not null default 'pending' check (status in ('pending','approved','rejected','ended')),
  reject_reason text,
  created_at timestamptz not null default now(),
  check (valid_to >= valid_from and valid_to <= valid_from + 90)
);
alter table public.coupons enable row level security;

create or replace function public.coupons_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare m merchants;
begin
  select * into m from merchants where id = new.merchant_id;
  if not found then raise exception 'no merchant'; end if;
  if not public.ads_allowed(m.category) then raise exception 'ads not allowed for this category'; end if;
  if auth.uid() is not null and not public.is_admin() then
    if m.owner <> auth.uid() then raise exception 'forbidden'; end if;
    if m.status <> 'approved' then raise exception 'merchant not approved'; end if;
    new.status := 'pending';
    new.reject_reason := null;
  end if;
  return new;
end $$;
create trigger coupons_guard before insert or update on public.coupons for each row execute function public.coupons_guard();

create policy "coupons: public read approved" on public.coupons for select to anon, authenticated
  using (status = 'approved' and valid_to >= current_date);
create policy "coupons: owner read" on public.coupons for select to authenticated
  using (exists (select 1 from merchants m where m.id = merchant_id and m.owner = (select auth.uid())) or (select public.is_admin()));
create policy "coupons: owner write" on public.coupons for insert to authenticated
  with check (exists (select 1 from merchants m where m.id = merchant_id and m.owner = (select auth.uid())) or (select public.is_admin()));
create policy "coupons: owner update" on public.coupons for update to authenticated
  using (exists (select 1 from merchants m where m.id = merchant_id and m.owner = (select auth.uid())) or (select public.is_admin()));
create policy "coupons: owner delete" on public.coupons for delete to authenticated
  using (exists (select 1 from merchants m where m.id = merchant_id and m.owner = (select auth.uid())) or (select public.is_admin()));
grant select on public.coupons to anon;
grant select, insert, update, delete on public.coupons to authenticated;

-- 관리자: 알림 직접 쓰기·승인
create policy "notices: admin all" on public.notices for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, insert, update on public.notices to authenticated;

-- 관리자 심사 함수
create or replace function public.review_merchant(p_id uuid, p_approve boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  update merchants set status = case when p_approve then 'approved' else 'rejected' end,
    reject_reason = case when p_approve then null else p_reason end, reviewed_at = now() where id = p_id;
end $$;

create or replace function public.review_coupon(p_id bigint, p_approve boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
declare c coupons; m merchants;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  update coupons set status = case when p_approve then 'approved' else 'rejected' end,
    reject_reason = case when p_approve then null else p_reason end where id = p_id returning * into c;
  if p_approve and c.want_push then
    select * into m from merchants where id = c.merchant_id;
    if ads_allowed(m.category) then
      insert into notices (kind, area, title, body, merchant_id, status)
      values ('ad', m.area, c.title, c.body, m.id, 'approved');
    end if;
  end if;
end $$;

-- 관리자 대시보드 숫자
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
    'coupons_pending', (select count(*) from coupons where status = 'pending'),
    'presence_now', (select count(*) from presence where updated_at > now() - interval '10 minutes')
  );
end $$;

revoke all on function public.review_merchant, public.review_coupon, public.admin_stats from public, anon;
grant execute on function public.review_merchant, public.review_coupon, public.admin_stats to authenticated;
revoke all on function public.merchants_guard, public.coupons_guard from public, anon, authenticated;

-- 지도용 공개 목록은 뷰 대신 함수로 (공개 칸만)
create or replace function public.shops_in(p_area text)
returns table (id uuid, category text, name jsonb, description jsonb, address text, phone text, lat double precision, lon double precision, area text, ads_ok boolean)
language sql security definer stable set search_path = public as $$
  select id, category, name, description, address, phone, lat, lon, area, public.ads_allowed(category)
  from merchants where status = 'approved' and area = p_area limit 300
$$;
revoke all on function public.shops_in(text) from public;
grant execute on function public.shops_in(text) to anon, authenticated;
alter view public.public_merchants set (security_invoker = true);
revoke all on public.public_merchants from anon, authenticated;
