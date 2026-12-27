-- 정보 기여자·로컬 가이드
--   가입할 때(또는 내 정보에서) 체크하면: 정보 기여자(contributor) = 바로, 로컬 가이드(guide) = 관리자 확인 뒤
--   자기 동네·잘 아는 지역(home_areas, 5곳까지)의 정보만 올릴 수 있음(submit_tip)
--   기여자 글은 관리자 확인 뒤 보이고, 확인된 가이드가 맡은 지역(guide_areas)에 쓴 글은 바로 보임
--   신고 3건이면 저절로 가려짐(게시판과 같은 신고 표). 링크는 못 넣음(광고 막기). 가맹점 계정은 못 씀

-- 1) 회원 정보 칸
alter table public.profiles
  add column if not exists helper text[] not null default '{}',
  add column if not exists home_areas text[] not null default '{}',
  add column if not exists guide_intro text,
  add column if not exists guide_status text,
  add column if not exists guide_areas text[] not null default '{}',
  add column if not exists guide_note text,
  add column if not exists guide_at timestamptz;
alter table public.profiles drop constraint if exists profiles_helper_check;
alter table public.profiles add constraint profiles_helper_check check (helper <@ array['contributor', 'guide']);
alter table public.profiles drop constraint if exists profiles_home_areas_check;
alter table public.profiles add constraint profiles_home_areas_check check (cardinality(home_areas) <= 5);
alter table public.profiles drop constraint if exists profiles_guide_check;
alter table public.profiles add constraint profiles_guide_check check (
  (guide_status is null or guide_status in ('pending', 'approved', 'rejected'))
  and char_length(guide_intro) <= 200 and char_length(guide_note) <= 200);
create index if not exists profiles_guide_status_idx on public.profiles (guide_status) where guide_status is not null;

-- 본인은 신청(helper·home_areas·guide_intro)만 바꾸고, 확인 결과(guide_status·guide_areas·guide_note)는 관리자 함수만 바꿈
create or replace function public.profiles_helper_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare st text; ga text[]; nt text; ha text[]; it text; ts timestamptz;
begin
  if coalesce(current_setting('kqm.guide_review', true), '') = '1' then return new; end if;
  if tg_op = 'UPDATE' then
    st := old.guide_status; ga := old.guide_areas; nt := old.guide_note; ha := old.home_areas; it := old.guide_intro; ts := old.guide_at;
  end if;
  ga := coalesce(ga, '{}'); ha := coalesce(ha, '{}');
  new.helper := array(select distinct x from unnest(coalesce(new.helper, '{}')) x where x in ('contributor', 'guide') order by x);
  new.home_areas := array(select x from unnest(coalesce(new.home_areas, '{}')) with ordinality t(x, i)
    where x ~ '^[a-z0-9-]{2,40}$' group by x order by min(i) limit 5);
  new.guide_intro := nullif(left(btrim(coalesce(new.guide_intro, '')), 200), '');
  -- 맡은 지역에서 뺀 곳은 확인도 풀림
  new.guide_areas := array(select x from unnest(ga) x where x = any(new.home_areas));
  new.guide_note := nt; new.guide_at := ts;
  if not ('guide' = any(new.helper)) then
    new.guide_status := null; new.guide_areas := '{}'; new.guide_note := null; new.guide_at := null;
  elsif cardinality(new.home_areas) > 0 and new.home_areas <@ new.guide_areas then
    new.guide_status := 'approved';
  elsif st is null or st = 'approved'
     or (st = 'rejected' and (new.home_areas is distinct from ha or new.guide_intro is distinct from it)) then
    new.guide_status := 'pending'; new.guide_note := null; new.guide_at := now();
  else
    new.guide_status := st;
  end if;
  return new;
end $$;
revoke all on function public.profiles_helper_guard() from public, anon, authenticated;
drop trigger if exists profiles_helper_guard on public.profiles;
create trigger profiles_helper_guard
  before insert or update of helper, home_areas, guide_intro, guide_status, guide_areas, guide_note, guide_at on public.profiles
  for each row execute function public.profiles_helper_guard();

-- 2) 동네 정보
create table if not exists public.local_tips (
  id bigint generated always as identity primary key,
  author uuid not null references auth.users (id) on delete cascade,
  author_name text not null default '',
  author_flag text not null default '',
  area text not null check (area ~ '^[a-z0-9-]{2,40}$'),
  kind text not null check (kind in ('food', 'spot', 'walk', 'shop', 'tip', 'care')),
  title text not null check (char_length(title) between 2 and 60),
  body text not null check (char_length(body) between 10 and 600),
  lang text not null check (lang in ('ko', 'en', 'zh', 'ja')),
  place text check (char_length(place) <= 80),
  place_id text check (char_length(place_id) <= 80),
  lat double precision,
  lon double precision,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  hidden boolean not null default false,
  reports int not null default 0,
  reject_reason text check (char_length(reject_reason) <= 200),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists local_tips_area_idx on public.local_tips (area, created_at desc) where status = 'approved' and not hidden;
create index if not exists local_tips_author_idx on public.local_tips (author, created_at desc);
create index if not exists local_tips_wait_idx on public.local_tips (created_at) where status = 'pending';
alter table public.local_tips enable row level security;
revoke all on public.local_tips from anon, authenticated;
grant select, delete on public.local_tips to authenticated;
create policy "local_tips: own or admin read" on public.local_tips for select to authenticated
  using (author = (select auth.uid()) or (select public.is_admin()));
create policy "local_tips: own or admin delete" on public.local_tips for delete to authenticated
  using (author = (select auth.uid()) or (select public.is_admin()));
-- 쓰기는 아래 함수로만, 다른 사람 글 읽기도 아래 함수로만(작성자 계정 번호는 로그인한 사람에게만)

create or replace function public.submit_tip(p_area text, p_kind text, p_title text, p_body text, p_lang text,
  p_place text default null, p_place_id text default null, p_lat double precision default null, p_lon double precision default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p profiles; n int; r local_tips; t text := btrim(coalesce(p_title, '')); b text := btrim(coalesce(p_body, ''));
begin
  if uid is null then raise exception 'login'; end if;
  if is_banned(uid) then raise exception 'banned'; end if;
  select * into p from profiles where id = uid;
  if p.nickname is null or btrim(p.nickname) = '' then raise exception 'nickname'; end if;
  if p.account_type = 'merchant' and not is_admin() then raise exception 'merchant_account'; end if;
  if coalesce(cardinality(p.helper), 0) = 0 then raise exception 'role'; end if;
  if not (p_area = any(p.home_areas)) then raise exception 'area'; end if;
  if char_length(t) not between 2 and 60 or char_length(b) not between 10 and 600 then raise exception 'length'; end if;
  if (t || ' ' || b || ' ' || coalesce(p_place, '')) ~* '(https?://|www\.|t\.me/|line\.me|open\.kakao)' then raise exception 'link'; end if;
  select count(*) into n from local_tips where author = uid and created_at > now() - interval '1 day';
  if n >= 10 then raise exception 'slowdown'; end if;
  insert into local_tips (author, author_name, author_flag, area, kind, title, body, lang, place, place_id, lat, lon, status, reviewed_at)
  values (uid, p.nickname, coalesce(p.country, ''), p_area, p_kind, t, b, p_lang,
    nullif(left(btrim(coalesce(p_place, '')), 80), ''), nullif(left(coalesce(p_place_id, ''), 80), ''),
    case when p_lat between 32 and 39.5 and p_lon between 124 and 132 then p_lat end,
    case when p_lat between 32 and 39.5 and p_lon between 124 and 132 then p_lon end,
    case when p_area = any(p.guide_areas) then 'approved' else 'pending' end,
    case when p_area = any(p.guide_areas) then now() end)
  returning * into r;
  return jsonb_build_object('id', r.id, 'status', r.status);
end $$;

-- 지역의 동네 정보 (확인된 것만, 가이드 글 먼저). 내가 차단한 사람 글은 뺌
create or replace function public.area_tips(p_area text)
returns table (id bigint, area text, kind text, title text, body text, lang text, place text, place_id text,
  lat double precision, lon double precision, name text, flag text, guide boolean, author uuid, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select t.id, t.area, t.kind, t.title, t.body, t.lang, t.place, t.place_id, t.lat, t.lon,
    t.author_name, t.author_flag, coalesce(t.area = any(p.guide_areas), false),
    case when (select auth.uid()) is not null then t.author end, t.created_at
  from local_tips t left join profiles p on p.id = t.author
  where t.area = p_area and t.status = 'approved' and not t.hidden
    and not exists (select 1 from community_bans b where b.user_id = t.author and b.active)
    and not exists (select 1 from blocks k where k.user_id = (select auth.uid()) and k.blocked = t.author)
  order by 13 desc, t.created_at desc
  limit 40
$$;

-- 3) 관리자
create or replace function public.admin_guides()
returns table (id uuid, username text, nickname text, country text, resident text, helper text[], home_areas text[], guide_areas text[],
  guide_intro text, guide_status text, guide_note text, guide_at timestamptz, tips int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  return query
  select p.id, p.username, p.nickname, p.country, p.resident, p.helper, p.home_areas, p.guide_areas, p.guide_intro, p.guide_status, p.guide_note, p.guide_at,
    (select count(*)::int from local_tips t where t.author = p.id and t.status = 'approved' and not t.hidden)
  from profiles p where p.guide_status is not null
  order by (p.guide_status = 'pending') desc, p.guide_at desc nulls last limit 200;
end $$;

create or replace function public.review_guide(p_user uuid, p_ok boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  perform set_config('kqm.guide_review', '1', true);
  if p_ok then
    update profiles set guide_status = 'approved', guide_areas = home_areas, guide_note = null, guide_at = now()
      where id = p_user and 'guide' = any(helper);
  else
    update profiles set guide_status = 'rejected', guide_areas = '{}', guide_note = left(p_reason, 200), guide_at = now()
      where id = p_user and 'guide' = any(helper);
  end if;
  if not found then raise exception 'no user'; end if;
  perform set_config('kqm.guide_review', '', true);
  insert into admin_log (admin, action, target, detail)
    values (auth.uid(), 'guides.review', p_user::text, jsonb_strip_nulls(jsonb_build_object('ok', p_ok, 'reason', left(p_reason, 200))));
end $$;

create or replace function public.review_tip(p_id bigint, p_ok boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  update local_tips set status = case when p_ok then 'approved' else 'rejected' end,
    reject_reason = case when p_ok then null else left(p_reason, 200) end, reviewed_at = now() where id = p_id;
  if not found then raise exception 'gone'; end if;
end $$;

-- 신고·관리 기록·통계·보관 기간에 동네 정보 더하기 (나머지는 지금 DB 정의 그대로)
alter table public.reports drop constraint if exists reports_kind_check;
alter table public.reports add constraint reports_kind_check check (kind in ('post', 'comment', 'activity', 'message', 'tip'));

create or replace function public.report_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  select count(*) into n from reports where kind = new.kind and target = new.target;
  if new.kind = 'post' then update posts set reports = n, hidden = hidden or n >= 3 where id = new.target;
  elsif new.kind = 'comment' then update comments set reports = n, hidden = hidden or n >= 3 where id = new.target;
  elsif new.kind = 'activity' then update activities set reports = n, hidden = hidden or n >= 3 where id = new.target;
  elsif new.kind = 'message' then update messages set reports = n, hidden = hidden or n >= 3 where id = new.target;
  elsif new.kind = 'tip' then update local_tips set reports = n, hidden = hidden or n >= 3 where id = new.target;
  end if;
  return null;
end $$;

create or replace function public.mod_decide(p_kind text, p_target bigint, p_hide boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  if p_kind = 'post' then update posts set hidden = p_hide where id = p_target;
  elsif p_kind = 'comment' then update comments set hidden = p_hide where id = p_target;
  elsif p_kind = 'activity' then update activities set hidden = p_hide where id = p_target;
  elsif p_kind = 'message' then update messages set hidden = p_hide where id = p_target;
  elsif p_kind = 'tip' then update local_tips set hidden = p_hide where id = p_target;
  end if;
  update reports set status = 'done' where kind = p_kind and target = p_target;
end $$;

create or replace function public.mod_queue()
returns table (kind text, target bigint, n integer, reasons text[], preview text, author uuid, author_name text, hidden boolean, last_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  return query
  select r.kind, r.target, count(*)::int, array_agg(r.reason) filter (where r.reason is not null),
    coalesce(p.title || ' — ' || left(p.body, 120), c.body, ac.title || ' — ' || left(ac.body, 120), m.body, lt.title || ' — ' || left(lt.body, 120)),
    coalesce(p.author, c.author, ac.host, m.author, lt.author),
    coalesce(p.author_name, c.author_name, ac.host_name, m.author_name, lt.author_name),
    coalesce(p.hidden, c.hidden, ac.hidden, m.hidden, lt.hidden),
    max(r.created_at)
  from reports r
  left join posts p on r.kind = 'post' and p.id = r.target
  left join comments c on r.kind = 'comment' and c.id = r.target
  left join activities ac on r.kind = 'activity' and ac.id = r.target
  left join messages m on r.kind = 'message' and m.id = r.target
  left join local_tips lt on r.kind = 'tip' and lt.id = r.target
  where r.status = 'open'
  group by r.kind, r.target, p.title, p.body, c.body, ac.title, ac.body, m.body, lt.title, lt.body, p.author, c.author, ac.host, m.author, lt.author,
    p.author_name, c.author_name, ac.host_name, m.author_name, lt.author_name, p.hidden, c.hidden, ac.hidden, m.hidden, lt.hidden
  order by max(r.created_at) desc
  limit 100;
end $$;

drop trigger if exists local_tips_admin_audit on public.local_tips;
create trigger local_tips_admin_audit after insert or update or delete on public.local_tips for each row execute function public.admin_audit();

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'users', (select count(*) from auth.users),
    'users_user', (select count(*) from profiles where account_type = 'user'),
    'users_merchant', (select count(*) from profiles where account_type = 'merchant'),
    'admins', (select count(*) from admins),
    'new_users_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'subs_info', (select count(*) from push_subs where info),
    'subs_ads', (select count(*) from push_subs where ads),
    'merchants_pending', (select count(*) from merchants where status = 'pending'),
    'merchants_approved', (select count(*) from merchants where status = 'approved'),
    'locations_pending', (select count(*) from merchants where loc_req is not null),
    'coupons_pending', (select count(*) from coupons where status = 'pending'),
    'posts_7d', (select count(*) from posts where created_at > now() - interval '7 days'),
    'reports_open', (select count(*) from reports where status = 'open'),
    'live_reports_now', (select count(*) from live_reports where expires_at > now()),
    'presence_now', (select count(*) from presence where updated_at > now() - interval '10 minutes'),
    'guides_pending', (select count(*) from profiles where guide_status = 'pending'),
    'guides_approved', (select count(*) from profiles where cardinality(guide_areas) > 0),
    'tips_pending', (select count(*) from local_tips where status = 'pending'),
    'tips_approved', (select count(*) from local_tips where status = 'approved' and not hidden)
  );
end $$;

-- 돌려보낸 동네 정보는 90일 뒤 지움 (매일 새벽)
select cron.schedule('purge-local-tips', '23 18 * * *',
  $$delete from public.local_tips where status = 'rejected' and reviewed_at < now() - interval '90 days'$$);

revoke all on function public.submit_tip(text, text, text, text, text, text, text, double precision, double precision),
  public.admin_guides(), public.review_guide(uuid, boolean, text), public.review_tip(bigint, boolean, text) from public, anon;
grant execute on function public.submit_tip(text, text, text, text, text, text, text, double precision, double precision),
  public.admin_guides(), public.review_guide(uuid, boolean, text), public.review_tip(bigint, boolean, text) to authenticated;
revoke all on function public.area_tips(text) from public;
grant execute on function public.area_tips(text) to anon, authenticated;
