-- 쿠폰 뿌리기: 사장님이 수량(예: 30장)을 정하면 가게 주변 지도에 아이템처럼 흩어지고,
-- 근처에 간 사용자가 주워서 내 쿠폰함에 담음. 1인(기기·계정) 1장, 다 주우면 사라짐.
alter table public.coupons add column if not exists quantity int not null default 0 check (quantity between 0 and 200);
alter table public.coupons add column if not exists drop_radius int not null default 300 check (drop_radius in (100, 300, 600));
alter table public.coupons add column if not exists claimed int not null default 0;
alter table public.coupons add column if not exists used int not null default 0;

create table if not exists public.coupon_claims (
  id bigint generated always as identity primary key,
  coupon_id bigint not null references public.coupons (id) on delete cascade,
  slot int not null,
  device_id uuid not null,
  secret_hash text not null,
  user_id uuid references auth.users (id) on delete set null,
  code text not null,
  claimed_at timestamptz not null default now(),
  used_at timestamptz,
  unique (coupon_id, slot),
  unique (coupon_id, device_id)
);
alter table public.coupon_claims enable row level security;
revoke all on public.coupon_claims from anon, authenticated;

-- 아이템 위치: 가게에서 slot마다 정해진 방향·거리 (앱과 같은 공식)
create or replace function public.drop_pos(p_coupon bigint, p_slot int, p_lat double precision, p_lon double precision, p_r int, out lat double precision, out lon double precision)
language sql immutable set search_path = '' as $$
  select p_lat - (sqrt(((p_coupon * 71 + p_slot * 389) % 1000) / 1000.0) * p_r * 0.92 + p_r * 0.08) * cos(radians((p_coupon * 131 + p_slot * 977) % 360)) / 110540,
         p_lon + (sqrt(((p_coupon * 71 + p_slot * 389) % 1000) / 1000.0) * p_r * 0.92 + p_r * 0.08) * sin(radians((p_coupon * 131 + p_slot * 977) % 360)) / 88300
$$;

-- 이 지역에 뿌려진 쿠폰들 (남은 칸 계산은 앱에서)
create or replace function public.coupon_drops(p_area text)
returns table (coupon_id bigint, merchant_id uuid, shop jsonb, title jsonb, body jsonb, lat double precision, lon double precision,
  drop_radius int, quantity int, taken int[], valid_to date)
language sql security definer stable set search_path = public as $$
  select c.id, m.id, m.name, c.title, c.body, m.lat, m.lon, c.drop_radius, c.quantity,
    coalesce((select array_agg(k.slot) from coupon_claims k where k.coupon_id = c.id), '{}'), c.valid_to
  from coupons c join merchants m on m.id = c.merchant_id
  where m.area = p_area and m.status = 'approved' and c.status = 'approved' and c.quantity > c.claimed
    and current_date between c.valid_from and c.valid_to and public.ads_allowed(m.category)
  limit 50
$$;

-- 줍기: 근처(약 120m)에서만, 1인 1장
create or replace function public.claim_coupon(p_coupon bigint, p_slot int, p_device uuid, p_secret text, p_lat double precision, p_lon double precision)
returns text
language plpgsql security definer set search_path = public, extensions as $$
declare c coupons; m merchants; pos record; code text; h text := encode(extensions.digest(p_secret, 'sha256'), 'hex');
begin
  if length(p_secret) < 32 then raise exception 'invalid'; end if;
  select * into c from coupons where id = p_coupon for update;
  if not found or c.status <> 'approved' or current_date not between c.valid_from and c.valid_to then raise exception 'gone'; end if;
  if p_slot < 0 or p_slot >= c.quantity or c.claimed >= c.quantity then raise exception 'soldout'; end if;
  select * into m from merchants where id = c.merchant_id;
  select * into pos from drop_pos(c.id, p_slot, m.lat, m.lon, c.drop_radius);
  if approx_m(pos.lat, pos.lon, p_lat, p_lon) > 120 then raise exception 'far'; end if;
  if exists (select 1 from coupon_claims where coupon_id = c.id and (device_id = p_device or (auth.uid() is not null and user_id = auth.uid()))) then
    raise exception 'already';
  end if;
  if exists (select 1 from coupon_claims where coupon_id = c.id and slot = p_slot) then raise exception 'taken'; end if;
  code := upper(substr(encode(extensions.gen_random_bytes(6), 'hex'), 1, 6));
  insert into coupon_claims (coupon_id, slot, device_id, secret_hash, user_id, code) values (c.id, p_slot, p_device, h, auth.uid(), code);
  update coupons set claimed = claimed + 1 where id = c.id;
  return code;
end $$;

-- 내 쿠폰함
create or replace function public.my_coupons(p_device uuid, p_secret text)
returns table (id bigint, coupon_id bigint, code text, claimed_at timestamptz, used_at timestamptz, title jsonb, body jsonb, valid_to date,
  shop jsonb, lat double precision, lon double precision, area text)
language sql security definer stable set search_path = public, extensions as $$
  select k.id, c.id, k.code, k.claimed_at, k.used_at, c.title, c.body, c.valid_to, m.name, m.lat, m.lon, m.area
  from coupon_claims k join coupons c on c.id = k.coupon_id join merchants m on m.id = c.merchant_id
  where (k.device_id = p_device and k.secret_hash = encode(extensions.digest(p_secret, 'sha256'), 'hex'))
     or (auth.uid() is not null and k.user_id = auth.uid())
  order by k.claimed_at desc limit 100
$$;

-- 가게에서 사용 (한 번만)
create or replace function public.use_coupon(p_claim bigint, p_device uuid, p_secret text) returns timestamptz
language plpgsql security definer set search_path = public, extensions as $$
declare k coupon_claims;
begin
  select * into k from coupon_claims where id = p_claim and used_at is null
    and ((device_id = p_device and secret_hash = encode(extensions.digest(p_secret, 'sha256'), 'hex')) or (auth.uid() is not null and user_id = auth.uid()))
    for update;
  if not found then raise exception 'invalid'; end if;
  update coupon_claims set used_at = now() where id = k.id;
  update coupons set used = used + 1 where id = k.coupon_id;
  return now();
end $$;

revoke all on function public.coupon_drops, public.claim_coupon, public.my_coupons, public.use_coupon, public.drop_pos from public;
grant execute on function public.coupon_drops, public.claim_coupon, public.my_coupons, public.use_coupon, public.drop_pos to anon, authenticated;

-- 줍기·노출 수 같은 숫자만 바뀌는 업데이트는 심사 규칙을 건너뜀 (로그인 사용자가 주울 때 막히지 않게)
create or replace function public.coupons_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare m merchants;
begin
  if tg_op = 'UPDATE' and new.merchant_id = old.merchant_id and new.title = old.title and new.body = old.body
     and new.valid_from = old.valid_from and new.valid_to = old.valid_to and new.want_push = old.want_push
     and new.status = old.status and new.radius_m = old.radius_m and new.quantity = old.quantity and new.drop_radius = old.drop_radius then
    return new;
  end if;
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
revoke all on function public.coupons_guard from public, anon, authenticated;
