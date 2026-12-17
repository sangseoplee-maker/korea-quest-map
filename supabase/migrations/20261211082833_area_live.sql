-- 지역 지도 묶음: 제보·쿠폰 상자·주변 여행자·모임·지도 글을 한 번에 (DB 부하 줄이기)
-- 지도 한 화면이 1분에 7번 묻던 것을 1번으로. 숨긴 글·끝난 모임은 빼고, 차단 거르기는 앱이 함.
create or replace function public.area_live(p_area text)
returns jsonb
language sql security definer stable set search_path = public as $$
  select jsonb_build_object(
    'reports', coalesce((select jsonb_agg(to_jsonb(r)) from public.live_reports_in(p_area) r), '[]'::jsonb),
    'drops', coalesce((select jsonb_agg(to_jsonb(d)) from public.coupon_drops(p_area) d), '[]'::jsonb),
    'neighbors', coalesce((select jsonb_agg(to_jsonb(n)) from public.nearby_presence(p_area) n), '[]'::jsonb),
    'posts', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.created_at desc) from (
        select id, author, author_name, author_flag, author_look, area, kind, title, body, place, place_id, rating,
          lat, lon, lang, likes, comments, created_at
        from posts
        where area = p_area and not hidden and lat is not null and lon is not null
        order by created_at desc limit 40
      ) p), '[]'::jsonb),
    'acts', coalesce((
      select jsonb_agg(to_jsonb(a) order by a.starts_at) from (
        select id, host, host_name, host_flag, host_look, area, title, body, starts_at, meet_place, lat, lon,
          capacity, joined, status, room_id
        from activities
        where area = p_area and not hidden and status = 'open' and starts_at > now() - interval '2 hours'
        order by starts_at limit 60
      ) a), '[]'::jsonb),
    'at', now()
  );
$$;

revoke all on function public.area_live(text) from public;
grant execute on function public.area_live(text) to anon, authenticated;
