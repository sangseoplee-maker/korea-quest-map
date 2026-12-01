-- 커뮤니티 2: 나가기·이용정지 해제는 지우지 않고 기록으로 남김 (left_at, active)
-- 모임방을 나가면 그 방 대화는 더 이상 못 읽음. 대화는 Realtime으로 실시간 전달.

alter table public.activity_members add column if not exists left_at timestamptz;
alter table public.room_members add column if not exists left_at timestamptz;
alter table public.community_bans add column if not exists active boolean not null default true;

create or replace function public.is_room_member(p_room bigint) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from room_members where room_id = p_room and user_id = auth.uid() and left_at is null)
$$;

create or replace function public.is_banned(p_user uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from community_bans where user_id = p_user and active)
$$;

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
    update activities set joined = (select count(*) from activity_members where activity_id = coalesce(new.activity_id, old.activity_id) and left_at is null)
      where id = coalesce(new.activity_id, old.activity_id);
  elsif tg_table_name = 'messages' then
    update rooms set last_at = new.created_at, last_text = left(new.body, 80) where id = new.room_id;
  end if;
  return null;
end $$;
create trigger members_count_upd after update of left_at on public.activity_members for each row execute function public.community_counts();

create or replace function public.community_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare p profiles; n int; uid uuid := auth.uid(); r rooms; other uuid;
begin
  if uid is null then raise exception 'login'; end if;
  if is_banned(uid) then raise exception 'banned'; end if;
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

create or replace function public.start_dm(p_other uuid) returns bigint
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me profiles; them profiles; k text; rid bigint;
begin
  if uid is null then raise exception 'login'; end if;
  if p_other = uid then raise exception 'self'; end if;
  if is_banned(uid) then raise exception 'banned'; end if;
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

create or replace function public.join_activity(p_id bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); a activities; p profiles;
begin
  if uid is null then raise exception 'login'; end if;
  if is_banned(uid) then raise exception 'banned'; end if;
  select * into p from profiles where id = uid;
  if p.nickname is null or btrim(p.nickname) = '' then raise exception 'nickname'; end if;
  select * into a from activities where id = p_id for update;
  if not found or a.hidden or a.status <> 'open' or a.starts_at < now() - interval '2 hours' then raise exception 'closed'; end if;
  if exists (select 1 from activity_members where activity_id = a.id and user_id = uid and left_at is null) then return a.room_id; end if;
  if is_blocked_between(uid, a.host) then raise exception 'blocked'; end if;
  if a.joined >= a.capacity then raise exception 'full'; end if;
  insert into activity_members (activity_id, user_id, name, flag, look) values (a.id, uid, p.nickname, coalesce(p.country, ''), p.look)
    on conflict (activity_id, user_id) do update set left_at = null, joined_at = now(), name = excluded.name, flag = excluded.flag, look = excluded.look;
  insert into room_members (room_id, user_id, name, flag) values (a.room_id, uid, p.nickname, coalesce(p.country, ''))
    on conflict (room_id, user_id) do update set left_at = null;
  perform set_config('kqm.sys', '1', true);
  insert into messages (room_id, body, system) values (a.room_id, '👋 ' || p.nickname || ' joined', true);
  perform set_config('kqm.sys', '', true);
  return a.room_id;
end $$;

create or replace function public.leave_activity(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); a activities; nm text;
begin
  select * into a from activities where id = p_id;
  if not found then return; end if;
  perform set_config('kqm.sys', '1', true);
  if a.host = uid then
    update activities set status = 'cancelled' where id = a.id;
    insert into messages (room_id, body, system) values (a.room_id, '❌ cancelled', true);
  elsif exists (select 1 from activity_members where activity_id = a.id and user_id = uid and left_at is null) then
    select name into nm from activity_members where activity_id = a.id and user_id = uid;
    insert into messages (room_id, body, system) values (a.room_id, '🚶 ' || nm || ' left', true);
    update activity_members set left_at = now() where activity_id = a.id and user_id = uid;
    update room_members set left_at = now() where room_id = a.room_id and user_id = uid;
  end if;
  perform set_config('kqm.sys', '', true);
end $$;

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
  where me.user_id = auth.uid() and me.left_at is null
    and not (r.kind = 'dm' and o.user_id is not null and exists (select 1 from blocks b where b.user_id = auth.uid() and b.blocked = o.user_id))
  order by r.last_at desc nulls last
  limit 60
$$;

create or replace function public.mod_ban(p_user uuid, p_ban boolean, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  insert into community_bans (user_id, reason, active) values (p_user, p_reason, p_ban)
    on conflict (user_id) do update set reason = coalesce(excluded.reason, community_bans.reason), active = p_ban;
end $$;

revoke all on function public.community_before_insert, public.community_counts, public.activity_after_insert, public.report_after_insert from public, anon, authenticated;
revoke all on function public.start_dm, public.join_activity, public.leave_activity, public.my_rooms, public.mark_read, public.mod_queue, public.mod_decide, public.mod_ban from public, anon;
grant execute on function public.start_dm, public.join_activity, public.leave_activity, public.my_rooms, public.mark_read, public.mod_queue, public.mod_decide, public.mod_ban to authenticated;
revoke all on function public.is_blocked_between, public.is_banned from public, anon, authenticated;
grant execute on function public.is_room_member to authenticated;

alter publication supabase_realtime add table public.messages;
