-- 정식 출시: 개인정보·위치 보관 기간 (개인정보처리방침과 같은 숫자로 맞출 것)
--   주변 여행자 위치(presence)        : 1시간 지나면 지움 (화면엔 10분 안 것만)
--   알림 구독의 대략 위치(cell)        : 1일 지나면 지움 (광고 도달 계산은 2시간 안 것만)
--   1년 넘게 갱신 없는 알림 구독      : 지움
--   현장 제보(위치·기기 id)           : 만료 30일 뒤 지움, 경험치는 기기별 누계로 옮겨 둠
--   가입·계정 찾기 시도 기록(IP)       : 30일 뒤 지움
--   계정 찾기 인증 코드               : 만료 하루 뒤 지움
--   쿠폰 받은 기록                    : 쿠폰 유효기간 끝나고 1년 뒤 지움
--   보낸 알림 기록                    : 1년 뒤 지움
--   관리자 작업 기록                  : 2년 뒤 지움
-- 회원 탈퇴(delete_me) 때는 계정에 묶인 프로필·글·댓글·메시지·좋아요·가게가 바로 함께 지워짐 (on delete cascade).

-- 지운 제보의 경험치를 남겨 두는 칸
alter table public.report_devices add column if not exists xp_banked int not null default 0;

create or replace function public.my_report_xp(p_device uuid, p_secret text) returns integer
language plpgsql stable security definer set search_path = public, extensions as $$
begin
  if not exists (select 1 from report_devices where device_id = p_device
                 and secret_hash = encode(extensions.digest(p_secret, 'sha256'), 'hex')) then return 0; end if;
  return coalesce((select xp_banked from report_devices where device_id = p_device), 0)
       + coalesce((select sum(r.xp) from live_reports r where r.device_id = p_device), 0)
       + coalesce((select sum(v.xp) from report_votes v where v.device_id = p_device), 0);
end $$;

create or replace function public.purge_old_data() returns jsonb
language plpgsql security definer set search_path = public as $$
declare n jsonb := '{}'; c int;
begin
  delete from presence where updated_at < now() - interval '1 hour';
  get diagnostics c = row_count; n := n || jsonb_build_object('presence', c);

  update push_subs set cell_lat = null, cell_lon = null, cell_at = null
    where cell_at < now() - interval '1 day';
  get diagnostics c = row_count; n := n || jsonb_build_object('push_cells', c);
  delete from push_subs where updated_at < now() - interval '1 year';
  get diagnostics c = row_count; n := n || jsonb_build_object('push_subs', c);

  -- 제보: 경험치를 기기 누계로 옮긴 뒤 지움 (투표는 제보와 함께 지워짐)
  create temp table if not exists _old_reports on commit drop as select id from live_reports where false;
  truncate _old_reports;
  insert into _old_reports select id from live_reports where expires_at < now() - interval '30 days';
  update report_devices d set xp_banked = d.xp_banked + s.xp
    from (select device_id, sum(xp)::int xp from (
            select r.device_id, r.xp from live_reports r join _old_reports o on o.id = r.id
            union all
            select v.device_id, v.xp from report_votes v join _old_reports o on o.id = v.report_id) t
          group by device_id) s
    where d.device_id = s.device_id;
  delete from live_reports r using _old_reports o where r.id = o.id;
  get diagnostics c = row_count; n := n || jsonb_build_object('live_reports', c);

  delete from signup_attempts where at < now() - interval '30 days';
  get diagnostics c = row_count; n := n || jsonb_build_object('signup_attempts', c);
  delete from recovery_attempts where at < now() - interval '30 days';
  get diagnostics c = row_count; n := n || jsonb_build_object('recovery_attempts', c);
  update account_recovery set code_hash = null, code_purpose = null, code_expires = null, code_tries = 0
    where code_expires < now() - interval '1 day';

  delete from coupon_claims k using coupons c2 where c2.id = k.coupon_id and c2.valid_to < current_date - 365;
  get diagnostics c = row_count; n := n || jsonb_build_object('coupon_claims', c);
  delete from notices where status in ('sent', 'rejected') and created_at < now() - interval '1 year';
  get diagnostics c = row_count; n := n || jsonb_build_object('notices', c);
  delete from admin_log where at < now() - interval '2 years';
  return n;
end $$;
revoke all on function public.purge_old_data() from public, anon, authenticated;

-- 매일 새벽 3시 17분(한국 시각)에 정리
select cron.schedule('purge-old-data', '17 18 * * *', 'select public.purge_old_data()');
