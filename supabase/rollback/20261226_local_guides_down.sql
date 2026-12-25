-- 되돌리기: 20261226000000_local_guides
-- 주의: 올라온 동네 정보(local_tips)와 가이드 신청 칸의 값이 모두 사라진다. 먼저 백업할 것.
begin;
select cron.unschedule('purge-local-tips');
drop function if exists public.submit_tip(text, text, text, text, text, text, text, double precision, double precision);
drop function if exists public.area_tips(text);
drop function if exists public.admin_guides();
drop function if exists public.review_guide(uuid, boolean, text);
drop function if exists public.review_tip(bigint, boolean, text);
delete from public.reports where kind = 'tip';
alter table public.reports drop constraint if exists reports_kind_check;
alter table public.reports add constraint reports_kind_check check (kind in ('post', 'comment', 'activity', 'message'));
-- 신고·통계 함수(report_after_insert·mod_decide·mod_queue·admin_stats)는 예전 정의로:
--   20261201165725_community_tables.sql, 20261201165914_community_soft_leave.sql, 20261217041741_account_roles.sql 의 것을 다시 실행
drop table if exists public.local_tips;
drop trigger if exists profiles_helper_guard on public.profiles;
drop function if exists public.profiles_helper_guard();
alter table public.profiles drop column if exists helper, drop column if exists home_areas, drop column if exists guide_intro,
  drop column if exists guide_status, drop column if exists guide_areas, drop column if exists guide_note, drop column if exists guide_at;
commit;
