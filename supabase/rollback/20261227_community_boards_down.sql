-- 되돌리기: 20261227234658_community_boards
-- 주의: 게시판·말머리·게시판마다 적은 것(먹은 것·비용·하루 코스)·고른 답이 사라진다. 글과 댓글은 남는다. 먼저 백업할 것.
begin;
drop function if exists public.board_posts(text, text, text, boolean, int, text, text, text);
drop function if exists public.pick_answer(bigint, bigint);
-- 검사 함수는 예전 정의로 (20261217041741_account_roles.sql)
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
drop function if exists public.clean_post_extra(text, jsonb);
drop index if exists public.posts_board_idx;
drop index if exists public.posts_best_comment_idx;
alter table public.posts drop column if exists board, drop column if exists sub, drop column if exists extra, drop column if exists best_comment;
commit;
