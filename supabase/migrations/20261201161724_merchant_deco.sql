-- (실제 DB 이력에서 옮겨 적음, 2026-12-17) 가게 꾸미기 + 지도용 shops_v2
alter table public.merchants add column if not exists deco jsonb check (deco is null or pg_column_size(deco) < 1500);
create or replace function public.shops_v2(p_area text)
returns table (id uuid, category text, name jsonb, description jsonb, address text, phone text, lat double precision, lon double precision, area text, ads_ok boolean, deco jsonb)
language sql security definer stable set search_path = public as $$
  select id, category, name, description, address, phone, lat, lon, area, public.ads_allowed(category), deco
  from merchants where status = 'approved' and area = p_area limit 300
$$;
revoke all on function public.shops_v2(text) from public;
grant execute on function public.shops_v2(text) to anon, authenticated;
