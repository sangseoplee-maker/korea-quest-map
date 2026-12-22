-- (실제 DB 이력에서 옮겨 적음, 2026-12-17) 지도에 보이는 가맹점은 함수로만 (공개 칸만)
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
