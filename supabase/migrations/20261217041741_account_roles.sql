-- 정식 출시: 계정 역할 나누기
--   일반 사용자(user)   : 지도·스탬프·커뮤니티·쿠폰 받기
--   가맹점 사장님(merchant): 가맹점 콘솔(/biz)에서 가게 등록·쿠폰·광고 알림. 커뮤니티 글은 못 씀(광고 막기)
--   앱 관리자(admins 표) : owner(총괄, 관리자 임명) / admin(운영). 관리 콘솔(/admin)에서 모든 것을 관리
-- 계정 종류는 가입 때 정해지고(signup Edge Function, 서비스 키) 본인은 바꿀 수 없음. 관리자만 바꿈.

-- 1) 계정 종류
alter table public.profiles add column if not exists account_type text not null default 'user';
alter table public.profiles drop constraint if exists profiles_account_type_check;
alter table public.profiles add constraint profiles_account_type_check check (account_type in ('user', 'merchant'));
create index if not exists profiles_account_type_idx on public.profiles (account_type);
-- 이미 가게를 등록한 계정은 가맹점 계정으로
update public.profiles p set account_type = 'merchant'
  where p.account_type <> 'merchant' and exists (select 1 from public.merchants m where m.owner = p.id);

-- 2) 관리자 등급
alter table public.admins add column if not exists role text not null default 'admin';
alter table public.admins drop constraint if exists admins_role_check;
alter table public.admins add constraint admins_role_check check (role in ('owner', 'admin'));
alter table public.admins add column if not exists note text check (char_length(note) <= 100);
alter table public.admins add column if not exists created_at timestamptz not null default now();

create or replace function public.is_owner() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from admins where user_id = (select auth.uid()) and role = 'owner')
$$;
revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

-- 앱·콘솔이 내 역할을 한 번에 알기: {"type":"user|merchant","admin":null|"owner"|"admin"}
create or replace function public.my_account() returns jsonb
language sql security definer stable set search_path = public as $$
  select jsonb_build_object(
    'type', (select account_type from profiles where id = (select auth.uid())),
    'admin', (select role from admins where user_id = (select auth.uid())))
$$;
revoke all on function public.my_account() from public, anon;
grant execute on function public.my_account() to authenticated;

-- 3) 본인이 바꿀 수 없는 칸: 아이디(누구도), 계정 종류(관리자만)
create or replace function public.profiles_guard_username() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then -- 서비스 키(서버)는 통과
    if tg_op = 'INSERT' then
      if not public.is_admin() then new.account_type := 'user'; end if;
    else
      if new.username is distinct from old.username then raise exception 'username_fixed'; end if;
      if new.account_type is distinct from old.account_type and not public.is_admin() then raise exception 'account_type_fixed'; end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard_username on public.profiles;
create trigger profiles_guard_username before insert or update on public.profiles
  for each row execute function public.profiles_guard_username();
revoke all on function public.profiles_guard_username() from public, anon, authenticated;

-- 4) 가게 등록은 가맹점 계정만
drop policy if exists "merchants: owner insert" on public.merchants;
create policy "merchants: owner insert" on public.merchants for insert to authenticated
  with check (owner = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.account_type = 'merchant'));

-- 5) 가맹점 계정은 커뮤니티 글·댓글·동행 모집을 못 씀 (메시지는 됨). 나머지는 지금 DB 정의 그대로.
create or replace function public.community_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare p profiles; n int; uid uuid := auth.uid(); r rooms; other uuid;
begin
  if uid is null then raise exception 'login'; end if;
  if is_banned(uid) then raise exception 'banned'; end if;
  select * into p from profiles where id = uid;
  if p.nickname is null or btrim(p.nickname) = '' then raise exception 'nickname'; end if;
  if p.account_type = 'merchant' and tg_table_name in ('posts', 'comments', 'activities') and not is_admin() then
    raise exception 'merchant_account';
  end if;
  if tg_table_name = 'posts' then
    select count(*) into n from posts where author = uid and created_at > now() - interval '1 day';
    if n >= 20 then raise exception 'slowdown'; end if;
    new.author := uid; new.author_name := p.nickname; new.author_flag := coalesce(p.country, ''); new.author_look := p.look;
    new.likes := 0; new.comments := 0; new.reports := 0; new.hidden := false; new.created_at := now();
  elsif tg_table_name = 'comments' then
    select count(*) into n from comments where author = uid and created_at > now() - interval '1 hour';
    if n >= 40 then raise exception 'slowdown'; end if;
    if not exists (select 1 from posts where id = new.post_id and not hidden) then raise exception 'gone'; end if;
    new.author := uid; new.author_name := p.nickname; new.author_flag := coalesce(p.country, '');
    new.reports := 0; new.hidden := false; new.created_at := now();
  elsif tg_table_name = 'activities' then
    select count(*) into n from activities where host = uid and created_at > now() - interval '1 day';
    if n >= 5 then raise exception 'slowdown'; end if;
    if new.starts_at < now() + interval '10 minutes' or new.starts_at > now() + interval '30 days' then raise exception 'time'; end if;
    new.host := uid; new.host_name := p.nickname; new.host_flag := coalesce(p.country, ''); new.host_look := p.look;
    new.joined := 0; new.status := 'open'; new.room_id := null; new.reports := 0; new.hidden := false; new.created_at := now();
  elsif tg_table_name = 'messages' then
    if not is_room_member(new.room_id) then raise exception 'forbidden'; end if;
    select count(*) into n from messages where author = uid and created_at > now() - interval '1 minute';
    if n >= 20 then raise exception 'slowdown'; end if;
    select * into r from rooms where id = new.room_id;
    if r.kind = 'dm' then
      select user_id into other from room_members where room_id = r.id and user_id <> uid limit 1;
      if other is not null and is_blocked_between(uid, other) then raise exception 'blocked'; end if;
    end if;
    new.author := uid; new.author_name := p.nickname; new.author_flag := coalesce(p.country, '');
    new.reports := 0; new.hidden := false; new.created_at := now();
    if coalesce(current_setting('kqm.sys', true), '') <> '1' then new.system := false; end if;
  end if;
  return new;
end $$;

-- 6) 관리자 작업 기록 (누가 언제 무엇을). 내용 전체는 남기지 않고 바뀐 칸 이름·상태만.
create table if not exists public.admin_log (
  id bigint generated always as identity primary key,
  admin uuid references auth.users (id) on delete set null,
  action text not null,
  target text,
  detail jsonb,
  at timestamptz not null default now()
);
create index if not exists admin_log_at_idx on public.admin_log (at desc);
create index if not exists admin_log_admin_idx on public.admin_log (admin);
alter table public.admin_log enable row level security;
revoke all on public.admin_log from anon, authenticated;
grant select on public.admin_log to authenticated;
create policy "admin_log: admin read" on public.admin_log for select to authenticated using ((select public.is_admin()));

create or replace function public.admin_audit() returns trigger
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); o jsonb := to_jsonb(old); n jsonb := to_jsonb(new); changed text[];
begin
  if uid is null or not public.is_admin() then return null; end if;
  if tg_op = 'UPDATE' then
    select array_agg(k order by k) into changed from jsonb_object_keys(n) k
      where n -> k is distinct from o -> k and k not in ('updated_at');
    if changed is null then return null; end if;
  end if;
  insert into admin_log (admin, action, target, detail) values (
    uid, tg_table_name || '.' || lower(tg_op),
    coalesce(n, o) ->> case when tg_table_name in ('admins', 'community_bans') then 'user_id' else 'id' end,
    jsonb_strip_nulls(jsonb_build_object('changed', changed, 'status', coalesce(n, o) -> 'status',
      'hidden', coalesce(n, o) -> 'hidden', 'role', coalesce(n, o) -> 'role', 'active', coalesce(n, o) -> 'active')));
  return null;
end $$;
revoke all on function public.admin_audit() from public, anon, authenticated;
do $$ declare t text; begin
  foreach t in array array['admins','merchants','coupons','notices','community_bans','posts','comments','activities','messages','live_reports'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_admin_audit', t);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.admin_audit()', t || '_admin_audit', t);
  end loop;
end $$;

-- 7) 관리자 총괄 기능 (모두 관리자만, 호출하면 기록)
-- 회원 목록·찾기 (아이디·닉네임), 종류로 거르기
create or replace function public.admin_users(p_q text default null, p_type text default null, p_limit int default 50, p_offset int default 0)
returns table (id uuid, username text, nickname text, account_type text, country text, resident text,
  created_at timestamptz, last_sign_in_at timestamptz, banned boolean, admin_role text, merchants int, posts int)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
  select u.id, p.username, p.nickname, coalesce(p.account_type, 'user'), p.country, p.resident,
    u.created_at, u.last_sign_in_at,
    exists (select 1 from community_bans b where b.user_id = u.id and b.active),
    (select a.role from admins a where a.user_id = u.id),
    (select count(*)::int from merchants m where m.owner = u.id),
    (select count(*)::int from posts x where x.author = u.id)
  from auth.users u left join profiles p on p.id = u.id
  where (p_type is null or coalesce(p.account_type, 'user') = p_type)
    and (p_q is null or p_q = '' or p.username ilike '%' || p_q || '%' or p.nickname ilike '%' || p_q || '%')
  order by u.created_at desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end $$;

-- 계정 종류 바꾸기. 가맹점 → 일반으로 바꾸면 그 사람 가게는 정지(suspended)
create or replace function public.admin_set_account_type(p_user uuid, p_type text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_type not in ('user', 'merchant') then raise exception 'type'; end if;
  update profiles set account_type = p_type where id = p_user;
  if not found then raise exception 'no user'; end if;
  if p_type = 'user' then update merchants set status = 'suspended' where owner = p_user and status <> 'suspended'; end if;
  insert into admin_log (admin, action, target, detail) values (auth.uid(), 'profiles.account_type', p_user::text, jsonb_build_object('type', p_type));
end $$;

-- 관리자 임명·해제 (총괄 관리자만). p_role null이면 해제. 마지막 총괄 관리자는 못 내림
create or replace function public.admin_set_admin(p_user uuid, p_role text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'forbidden'; end if;
  if p_role is not null and p_role not in ('owner', 'admin') then raise exception 'role'; end if;
  if exists (select 1 from admins where user_id = p_user and role = 'owner') and p_role is distinct from 'owner'
     and (select count(*) from admins where role = 'owner') <= 1 then raise exception 'last_owner'; end if;
  if p_role is null then delete from admins where user_id = p_user;
  else insert into admins (user_id, role, note) values (p_user, p_role, p_note)
       on conflict (user_id) do update set role = excluded.role, note = coalesce(excluded.note, admins.note);
  end if;
end $$;

-- 회원 탈퇴 처리 (관리자). 관리자 계정은 먼저 관리자에서 내려야 지울 수 있음
create or replace function public.admin_delete_user(p_user uuid, p_reason text default null) returns void
language plpgsql security definer set search_path = public, auth as $$
declare uname text;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if exists (select 1 from admins where user_id = p_user) then raise exception 'is_admin'; end if;
  select username into uname from profiles where id = p_user;
  delete from auth.users where id = p_user;
  if not found then raise exception 'no user'; end if;
  insert into admin_log (admin, action, target, detail)
    values (auth.uid(), 'users.delete', p_user::text, jsonb_strip_nulls(jsonb_build_object('username', uname, 'reason', left(p_reason, 200))));
end $$;

-- 현장 제보도 관리자가 보고 지움
drop policy if exists "live_reports: admin read" on public.live_reports;
drop policy if exists "live_reports: admin delete" on public.live_reports;
create policy "live_reports: admin read" on public.live_reports for select to authenticated using ((select public.is_admin()));
create policy "live_reports: admin delete" on public.live_reports for delete to authenticated using ((select public.is_admin()));
grant select, delete on public.live_reports to authenticated;

-- 통계에 회원 종류·커뮤니티·제보 더하기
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
    'presence_now', (select count(*) from presence where updated_at > now() - interval '10 minutes')
  );
end $$;

revoke all on function public.admin_users(text, text, int, int), public.admin_set_account_type(uuid, text),
  public.admin_set_admin(uuid, text, text), public.admin_delete_user(uuid, text), public.admin_stats() from public, anon;
grant execute on function public.admin_users(text, text, int, int), public.admin_set_account_type(uuid, text),
  public.admin_set_admin(uuid, text, text), public.admin_delete_user(uuid, text), public.admin_stats() to authenticated;
