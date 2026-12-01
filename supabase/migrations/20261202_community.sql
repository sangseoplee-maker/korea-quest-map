-- 커뮤니티: 정보 공유 게시판 · 동네 액티비티(모임) · 대화(1:1, 모임방) · 신고·차단
-- 읽기: 게시판·액티비티는 누구나 (숨김 제외). 쓰기·참가·대화: 로그인 + 닉네임 필수.
-- 작성자 이름·국기·아바타는 쓸 때 프로필에서 복사 (프로필 표는 계속 본인만 읽음).
-- 3명이 신고하면 자동으로 숨기고, 관리자가 최종 판단.

create table if not exists public.community_bans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  reason text,
  created_at timestamptz not null default now()
);
alter table public.community_bans enable row level security;

create table if not exists public.posts (
  id bigint generated always as identity primary key,
  author uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text not null default '',
  author_flag text not null default '',
  author_look jsonb,
  area text not null,
  kind text not null default 'tip' check (kind in ('tip', 'ask', 'review', 'free')),
  title text not null check (char_length(title) between 1 and 80),
  body text not null default '' check (char_length(body) <= 2000),
  place text check (char_length(place) <= 80),
  lat double precision,
  lon double precision,
  lang text check (lang in ('ko', 'en', 'zh', 'ja')),
  likes int not null default 0,
  comments int not null default 0,
  reports int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists posts_area_idx on public.posts (area, created_at desc);
alter table public.posts enable row level security;

create table if not exists public.comments (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts (id) on delete cascade,
  author uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text not null default '',
  author_flag text not null default '',
  body text not null check (char_length(body) between 1 and 1000),
  reports int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);
alter table public.comments enable row level security;

create table if not exists public.post_likes (
  post_id bigint not null references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (post_id, user_id)
);
alter table public.post_likes enable row level security;

create table if not exists public.rooms (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('dm', 'activity')),
  dm_key text unique,
  activity_id bigint,
  last_text text,
  last_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.rooms enable row level security;

create table if not exists public.room_members (
  room_id bigint not null references public.rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null default '',
  flag text not null default '',
  last_read timestamptz not null default now(),
  primary key (room_id, user_id)
);
create index if not exists room_members_user_idx on public.room_members (user_id);
alter table public.room_members enable row level security;

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  room_id bigint not null references public.rooms (id) on delete cascade,
  author uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text not null default '',
  author_flag text not null default '',
  body text not null check (char_length(body) between 1 and 1000),
  system boolean not null default false,
  reports int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists messages_room_idx on public.messages (room_id, created_at desc);
alter table public.messages enable row level security;

create table if not exists public.activities (
  id bigint generated always as identity primary key,
  host uuid not null default auth.uid() references auth.users (id) on delete cascade,
  host_name text not null default '',
  host_flag text not null default '',
  host_look jsonb,
  area text not null,
  title text not null check (char_length(title) between 1 and 80),
  body text not null default '' check (char_length(body) <= 1000),
  starts_at timestamptz not null,
  meet_place text not null check (char_length(meet_place) between 1 and 80),
  lat double precision not null,
  lon double precision not null,
  capacity int not null default 6 check (capacity between 2 and 30),
  joined int not null default 0,
  status text not null default 'open' check (status in ('open', 'cancelled')),
  room_id bigint references public.rooms (id) on delete set null,
  reports int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists activities_area_idx on public.activities (area, starts_at);
alter table public.activities enable row level security;

create table if not exists public.activity_members (
  activity_id bigint not null references public.activities (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null default '',
  flag text not null default '',
  look jsonb,
  joined_at timestamptz not null default now(),
  primary key (activity_id, user_id)
);
alter table public.activity_members enable row level security;

create table if not exists public.blocks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  blocked uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked)
);
alter table public.blocks enable row level security;

create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('post', 'comment', 'activity', 'message')),
  target bigint not null,
  reason text check (char_length(reason) <= 300),
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now(),
  unique (reporter, kind, target)
);
alter table public.reports enable row level security;

-- ───────── 도우미

create or replace function public.is_room_member(p_room bigint) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from room_members where room_id = p_room and user_id = auth.uid())
$$;

create or replace function public.is_blocked_between(a uuid, b uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from blocks where (user_id = a and blocked = b) or (user_id = b and blocked = a))
$$;

-- 쓰기 전에: 로그인·닉네임·차단 확인, 작성자 정보 채우기, 도배 방지
create or replace function public.community_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare p profiles; n int; uid uuid := auth.uid(); r rooms; other uuid;
begin
  if uid is null then raise exception 'login'; end if;
  if exists (select 1 from community_bans where user_id = uid) then raise exception 'banned'; end if;
  select * into p from profiles where id = uid;
  if p.nickname is null or btrim(p.nickname) = '' then raise exception 'nickname'; end if;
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

create trigger posts_before_insert before insert on public.posts for each row execute function public.community_before_insert();
create trigger comments_before_insert before insert on public.comments for each row execute function public.community_before_insert();
create trigger activities_before_insert before insert on public.activities for each row execute function public.community_before_insert();
create trigger messages_before_insert before insert on public.messages for each row execute function public.community_before_insert();

-- 숫자 세기
create or replace function public.community_counts() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'comments' then
    update posts set comments = (select count(*) from comments where post_id = coalesce(new.post_id, old.post_id) and not hidden)
      where id = coalesce(new.post_id, old.post_id);
  elsif tg_table_name = 'post_likes' then
    update posts set likes = (select count(*) from post_likes where post_id = coalesce(new.post_id, old.post_id))
      where id = coalesce(new.post_id, old.post_id);
  elsif tg_table_name = 'activity_members' then
    update activities set joined = (select count(*) from activity_members where activity_id = coalesce(new.activity_id, old.activity_id))
      where id = coalesce(new.activity_id, old.activity_id);
  elsif tg_table_name = 'messages' then
    update rooms set last_at = new.created_at, last_text = left(new.body, 80) where id = new.room_id;
  end if;
  return null;
end $$;
create trigger comments_count after insert or delete on public.comments for each row execute function public.community_counts();
create trigger likes_count after insert or delete on public.post_likes for each row execute function public.community_counts();
create trigger members_count after insert or delete on public.activity_members for each row execute function public.community_counts();
create trigger messages_room after insert on public.messages for each row execute function public.community_counts();

-- 액티비티를 만들면 모임 대화방을 만들고 주최자가 첫 참가자
create or replace function public.activity_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare rid bigint;
begin
  insert into rooms (kind, activity_id, last_at, last_text) values ('activity', new.id, now(), left(new.title, 80)) returning id into rid;
  update activities set room_id = rid where id = new.id;
  insert into room_members (room_id, user_id, name, flag) values (rid, new.host, new.host_name, new.host_flag);
  insert into activity_members (activity_id, user_id, name, flag, look) values (new.id, new.host, new.host_name, new.host_flag, new.host_look);
  return null;
end $$;
create trigger activity_after_insert after insert on public.activities for each row execute function public.activity_after_insert();

-- 신고 3건이면 자동 숨김
create or replace function public.report_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  select count(*) into n from reports where kind = new.kind and target = new.target;
  if new.kind = 'post' then update posts set reports = n, hidden = hidden or n >= 3 where id = new.target;
  elsif new.kind = 'comment' then update comments set reports = n, hidden = hidden or n >= 3 where id = new.target;
  elsif new.kind = 'activity' then update activities set reports = n, hidden = hidden or n >= 3 where id = new.target;
  elsif new.kind = 'message' then update messages set reports = n, hidden = hidden or n >= 3 where id = new.target;
  end if;
  return null;
end $$;
create trigger report_after_insert after insert on public.reports for each row execute function public.report_after_insert();

-- ───────── 권한 (RLS)

create policy "posts: read" on public.posts for select to anon, authenticated
  using (not hidden or author = (select auth.uid()) or (select public.is_admin()));
create policy "posts: write" on public.posts for insert to authenticated with check (author = (select auth.uid()));
create policy "posts: delete own" on public.posts for delete to authenticated using (author = (select auth.uid()) or (select public.is_admin()));

create policy "comments: read" on public.comments for select to anon, authenticated
  using (not hidden or author = (select auth.uid()) or (select public.is_admin()));
create policy "comments: write" on public.comments for insert to authenticated with check (author = (select auth.uid()));
create policy "comments: delete own" on public.comments for delete to authenticated using (author = (select auth.uid()) or (select public.is_admin()));

create policy "likes: own" on public.post_likes for select to authenticated using (user_id = (select auth.uid()));
create policy "likes: add" on public.post_likes for insert to authenticated with check (user_id = (select auth.uid()));
create policy "likes: remove" on public.post_likes for delete to authenticated using (user_id = (select auth.uid()));

create policy "activities: read" on public.activities for select to anon, authenticated
  using (not hidden or host = (select auth.uid()) or (select public.is_admin()));
create policy "activities: create" on public.activities for insert to authenticated with check (host = (select auth.uid()));

create policy "activity_members: read" on public.activity_members for select to authenticated using (true);

create policy "rooms: members" on public.rooms for select to authenticated using (public.is_room_member(id));
create policy "room_members: same room" on public.room_members for select to authenticated using (public.is_room_member(room_id));
create policy "messages: members read" on public.messages for select to authenticated
  using (public.is_room_member(room_id) and (not hidden or author = (select auth.uid())));
create policy "messages: members write" on public.messages for insert to authenticated
  with check (author = (select auth.uid()) and public.is_room_member(room_id));

create policy "blocks: own" on public.blocks for select to authenticated using (user_id = (select auth.uid()));
create policy "blocks: add" on public.blocks for insert to authenticated with check (user_id = (select auth.uid()) and blocked <> (select auth.uid()));
create policy "blocks: remove" on public.blocks for delete to authenticated using (user_id = (select auth.uid()));

create policy "reports: add" on public.reports for insert to authenticated with check (reporter = (select auth.uid()));
create policy "reports: admin" on public.reports for select to authenticated using ((select public.is_admin()));
create policy "bans: admin" on public.community_bans for select to authenticated using ((select public.is_admin()));

-- 표 직접 수정·삭제는 정책이 없어서 RLS가 막음 (아래 함수로만)

-- ───────── 함수

-- 1:1 대화 시작 (이미 있으면 그 방)
create or replace function public.start_dm(p_other uuid) returns bigint
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me profiles; them profiles; k text; rid bigint;
begin
  if uid is null then raise exception 'login'; end if;
  if p_other = uid then raise exception 'self'; end if;
  if exists (select 1 from community_bans where user_id = uid) then raise exception 'banned'; end if;
  select * into me from profiles where id = uid;
  if me.nickname is null or btrim(me.nickname) = '' then raise exception 'nickname'; end if;
  select * into them from profiles where id = p_other;
  if not found then raise exception 'gone'; end if;
  if is_blocked_between(uid, p_other) then raise exception 'blocked'; end if;
  k := least(uid::text, p_other::text) || ':' || greatest(uid::text, p_other::text);
  select id into rid from rooms where dm_key = k;
  if rid is null then
    insert into rooms (kind, dm_key) values ('dm', k) returning id into rid;
    insert into room_members (room_id, user_id, name, flag) values
      (rid, uid, me.nickname, coalesce(me.country, '')),
      (rid, p_other, coalesce(nullif(them.nickname, ''), '🙂'), coalesce(them.country, ''));
  end if;
  return rid;
end $$;

-- 액티비티 참가 → 모임 대화방에 들어감
create or replace function public.join_activity(p_id bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); a activities; p profiles;
begin
  if uid is null then raise exception 'login'; end if;
  if exists (select 1 from community_bans where user_id = uid) then raise exception 'banned'; end if;
  select * into p from profiles where id = uid;
  if p.nickname is null or btrim(p.nickname) = '' then raise exception 'nickname'; end if;
  select * into a from activities where id = p_id for update;
  if not found or a.hidden or a.status <> 'open' or a.starts_at < now() - interval '2 hours' then raise exception 'closed'; end if;
  if exists (select 1 from activity_members where activity_id = a.id and user_id = uid) then return a.room_id; end if;
  if is_blocked_between(uid, a.host) then raise exception 'blocked'; end if;
  if a.joined >= a.capacity then raise exception 'full'; end if;
  insert into activity_members (activity_id, user_id, name, flag, look) values (a.id, uid, p.nickname, coalesce(p.country, ''), p.look);
  insert into room_members (room_id, user_id, name, flag) values (a.room_id, uid, p.nickname, coalesce(p.country, '')) on conflict do nothing;
  perform set_config('kqm.sys', '1', true);
  insert into messages (room_id, body, system) values (a.room_id, '👋 ' || p.nickname || ' joined', true);
  perform set_config('kqm.sys', '', true);
  return a.room_id;
end $$;

-- 내 대화방 목록 (안 읽은 수 포함)
create or replace function public.my_rooms()
returns table (id bigint, kind text, title text, flag text, other uuid, activity_id bigint, starts_at timestamptz,
  last_text text, last_at timestamptz, unread int)
language sql security definer stable set search_path = public as $$
  select r.id, r.kind,
    case when r.kind = 'activity' then a.title else o.name end,
    case when r.kind = 'dm' then o.flag else '' end,
    o.user_id, a.id, a.starts_at, r.last_text, r.last_at,
    (select count(*)::int from messages m where m.room_id = r.id and m.created_at > me.last_read and m.author <> auth.uid() and not m.hidden)
  from room_members me
  join rooms r on r.id = me.room_id
  left join lateral (select x.user_id, x.name, x.flag from room_members x where x.room_id = r.id and x.user_id <> auth.uid() limit 1) o on r.kind = 'dm'
  left join activities a on a.id = r.activity_id
  where me.user_id = auth.uid()
    and not (r.kind = 'dm' and o.user_id is not null and exists (select 1 from blocks b where b.user_id = auth.uid() and b.blocked = o.user_id))
  order by r.last_at desc nulls last
  limit 60
$$;

create or replace function public.mark_read(p_room bigint) returns void
language sql security definer set search_path = public as $$
  update room_members set last_read = now() where room_id = p_room and user_id = auth.uid()
$$;

-- 관리자: 신고 목록·숨기기·커뮤니티 이용 정지
create or replace function public.mod_queue()
returns table (kind text, target bigint, n int, reasons text[], preview text, author uuid, author_name text, hidden boolean, last_at timestamptz)
language plpgsql security definer stable set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  return query
  select r.kind, r.target, count(*)::int, array_agg(r.reason) filter (where r.reason is not null),
    coalesce(p.title || ' — ' || left(p.body, 120), c.body, ac.title || ' — ' || left(ac.body, 120), m.body),
    coalesce(p.author, c.author, ac.host, m.author),
    coalesce(p.author_name, c.author_name, ac.host_name, m.author_name),
    coalesce(p.hidden, c.hidden, ac.hidden, m.hidden),
    max(r.created_at)
  from reports r
  left join posts p on r.kind = 'post' and p.id = r.target
  left join comments c on r.kind = 'comment' and c.id = r.target
  left join activities ac on r.kind = 'activity' and ac.id = r.target
  left join messages m on r.kind = 'message' and m.id = r.target
  where r.status = 'open'
  group by r.kind, r.target, p.title, p.body, c.body, ac.title, ac.body, m.body, p.author, c.author, ac.host, m.author,
    p.author_name, c.author_name, ac.host_name, m.author_name, p.hidden, c.hidden, ac.hidden, m.hidden
  order by max(r.created_at) desc
  limit 100;
end $$;

create or replace function public.mod_decide(p_kind text, p_target bigint, p_hide boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  if p_kind = 'post' then update posts set hidden = p_hide where id = p_target;
  elsif p_kind = 'comment' then update comments set hidden = p_hide where id = p_target;
  elsif p_kind = 'activity' then update activities set hidden = p_hide where id = p_target;
  elsif p_kind = 'message' then update messages set hidden = p_hide where id = p_target;
  end if;
  update reports set status = 'done' where kind = p_kind and target = p_target;
end $$;

revoke all on function public.community_before_insert, public.community_counts, public.activity_after_insert, public.report_after_insert from public, anon, authenticated;
revoke all on function public.start_dm, public.join_activity, public.my_rooms, public.mark_read, public.mod_queue, public.mod_decide from public, anon;
grant execute on function public.start_dm, public.join_activity, public.my_rooms, public.mark_read, public.mod_queue, public.mod_decide to authenticated;
revoke all on function public.is_blocked_between from public, anon, authenticated;
grant execute on function public.is_room_member to authenticated;

