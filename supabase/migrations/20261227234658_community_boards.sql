-- 커뮤니티 게시판 일곱 개를 서버에: 탭에서 쓴 글을 모두가 보게
-- 이미 있는 글 표(posts)에 게시판·말머리·게시판마다 묻는 것을 더함 → 신고·숨김·차단·관리자 화면·탈퇴 때 지우기가 그대로 이어짐.
-- '같이 가요'는 activities, '지금 현지'는 live_reports를 그대로 읽음(여기 안 들어옴).
-- 읽기는 board_posts 한 번으로(글 + 내 좋아요 + 첫 답), 쓰기는 지금처럼 posts·comments에 직접(아래 검사를 거침).

alter table public.posts add column if not exists board text;
alter table public.posts add column if not exists sub text;
alter table public.posts add column if not exists extra jsonb not null default '{}'::jsonb;
alter table public.posts add column if not exists best_comment bigint;
alter table public.posts add constraint posts_board_check check (board in ('trip', 'food', 'spot', 'ask', 'tip'));
alter table public.posts add constraint posts_sub_check check (char_length(sub) <= 12);
alter table public.posts add constraint posts_extra_check check (jsonb_typeof(extra) = 'object' and octet_length(extra::text) <= 16000);
alter table public.posts add constraint posts_best_comment_fkey foreign key (best_comment) references public.comments (id) on delete set null;
-- 게시판이 없던 때의 글 (옛 종류로 어림)
update public.posts set board = case kind when 'ask' then 'ask' when 'tip' then 'tip' when 'free' then 'trip' else 'spot' end where board is null;

create index if not exists posts_board_idx on public.posts (board, created_at desc) where not hidden;
create index if not exists posts_best_comment_idx on public.posts (best_comment);

-- 게시판마다 묻는 것만, 정한 길이로만 남김 (모르는 칸은 버림)
create or replace function public.clean_post_extra(p_board text, x jsonb) returns jsonb
language plpgsql immutable set search_path = public as $$
declare o jsonb := '{}'; days jsonb := '[]'; day jsonb; d jsonb; s jsonb; nm text; i int;
begin
  if x is null or jsonb_typeof(x) <> 'object' then return o; end if;
  if p_board = 'food' then
    if jsonb_typeof(x -> 'ate') = 'string' and btrim(x ->> 'ate') <> '' then o := o || jsonb_build_object('ate', left(btrim(x ->> 'ate'), 40)); end if;
    if jsonb_typeof(x -> 'won') = 'number' and (x ->> 'won')::numeric between 1 and 9999999 then o := o || jsonb_build_object('won', floor((x ->> 'won')::numeric)::int); end if;
    if x ->> 'wait' in ('0', '1', '2', '3') then o := o || jsonb_build_object('wait', (x ->> 'wait')::int); end if;
    if jsonb_typeof(x -> 'solo') = 'boolean' then o := o || jsonb_build_object('solo', x -> 'solo'); end if;
  elsif p_board = 'spot' then
    if x ->> 'stay' in ('0', '1', '2', '3') then o := o || jsonb_build_object('stay', (x ->> 'stay')::int); end if;
  elsif p_board = 'trip' then
    if jsonb_typeof(x -> 'cost') = 'string' and btrim(x ->> 'cost') <> '' then o := o || jsonb_build_object('cost', left(btrim(x ->> 'cost'), 40)); end if;
    if jsonb_typeof(x -> 'days') = 'array' then
      for d in select value from jsonb_array_elements(x -> 'days') limit 5 loop
        continue when jsonb_typeof(d) <> 'array';
        day := '[]'; i := 0;
        for s in select value from jsonb_array_elements(d) loop
          exit when i >= 12;
          nm := case when jsonb_typeof(s) = 'object' and jsonb_typeof(s -> 'name') = 'string' then left(btrim(s ->> 'name'), 40) end;
          continue when coalesce(nm, '') = '';
          day := day || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('name', nm,
            'id', case when s ->> 'id' ~ '^[A-Za-z0-9_:.-]{1,64}$' then s ->> 'id' end)));
          i := i + 1;
        end loop;
        if jsonb_array_length(day) > 0 then days := days || jsonb_build_array(day); end if;
      end loop;
      if jsonb_array_length(days) > 0 then o := o || jsonb_build_object('days', days); end if;
    end if;
  end if;
  return o;
end $$;
revoke all on function public.clean_post_extra(text, jsonb) from public, anon, authenticated;

-- 글·댓글 넣기 전 검사: 지금 정의에 게시판 맞추기와 링크 막기만 더함
create or replace function public.community_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare p profiles; n int; uid uuid := auth.uid(); r rooms; other uuid;
  -- 광고 글을 막으려 링크는 관리자만 (동네 정보와 같은 규칙)
  link constant text := '(https?://|www\.|t\.me/|line\.me|open\.kakao)';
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
    -- 게시판이 있으면 옛 종류를 거기에 맞추고, 없으면(지도에서 쓴 글) 종류로 게시판을 정함
    if new.board is null then
      new.board := case new.kind when 'ask' then 'ask' when 'tip' then 'tip' when 'free' then 'trip' else 'spot' end;
    end if;
    new.kind := case new.board when 'ask' then 'ask' when 'tip' then 'tip' when 'trip' then 'free' else 'review' end;
    if new.sub is not null and not (new.sub = any (case new.board
        when 'trip' then array['solo', 'two', 'family']
        when 'food' then array['market', 'meal', 'street', 'cafe']
        when 'spot' then array['palace', 'alley', 'sea', 'hill', 'art']
        when 'ask' then array['way', 'eat', 'book', 'plan']
        else array[]::text[] end)) then new.sub := null; end if;
    new.extra := clean_post_extra(new.board, new.extra);
    new.best_comment := null;
    if (new.title || ' ' || new.body || ' ' || coalesce(new.place, '') || ' ' || new.extra::text) ~* link and not is_admin() then raise exception 'link'; end if;
    new.author := uid; new.author_name := p.nickname; new.author_flag := coalesce(p.country, ''); new.author_look := p.look;
    new.likes := 0; new.comments := 0; new.reports := 0; new.hidden := false; new.created_at := now();
  elsif tg_table_name = 'comments' then
    select count(*) into n from comments where author = uid and created_at > now() - interval '1 hour';
    if n >= 40 then raise exception 'slowdown'; end if;
    if not exists (select 1 from posts where id = new.post_id and not hidden) then raise exception 'gone'; end if;
    if new.body ~* link and not is_admin() then raise exception 'link'; end if;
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
revoke all on function public.community_before_insert() from public, anon, authenticated;

-- 게시판 읽기. 아무것도 안 주면 게시판마다 새 글 6개씩(모아 보기), 게시판·낱말·장소를 주면 30개씩.
-- 숨긴 글·이용이 멈춘 사람·내가 차단한 사람 글은 뺌. 글쓴이 계정 번호는 로그인한 사람에게만(차단하기에 씀).
create or replace function public.board_posts(p_board text default null, p_area text default null, p_sub text default null,
  p_hot boolean default false, p_from int default 0, p_q text default null, p_place text default null, p_name text default null)
returns table (id bigint, board text, sub text, extra jsonb, area text, place text, place_id text, title text, body text, rating smallint, lang text,
  likes int, comments int, created_at timestamptz, name text, flag text, author uuid, mine boolean, liked boolean, best bigint, top jsonb)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare uid uuid := auth.uid(); q text; nm text; ids bigint[];
begin
  q := nullif(replace(replace(replace(left(btrim(coalesce(p_q, '')), 40), '\', '\\'), '%', '\%'), '_', '\_'), '');
  nm := nullif(replace(replace(replace(left(btrim(coalesce(p_name, '')), 40), '\', '\\'), '%', '\%'), '_', '\_'), '');
  if p_board is null and q is null and nm is null and p_place is null then
    select array_agg(x.id) into ids
    from unnest(array['trip', 'food', 'spot', 'ask', 'tip']) k
    cross join lateral (
      select t.id from posts t
      where t.board = k and not t.hidden and (p_area is null or t.area = p_area)
        and not exists (select 1 from community_bans b where b.user_id = t.author and b.active)
        and not exists (select 1 from blocks z where z.user_id = uid and z.blocked = t.author)
      order by t.created_at desc limit 6) x;
  else
    select array_agg(x.id) into ids from (
      select t.id from posts t
      where not t.hidden and (p_board is null or t.board = p_board) and (p_area is null or t.area = p_area) and (p_sub is null or t.sub = p_sub)
        and (q is null or t.title ilike '%' || q || '%' or t.body ilike '%' || q || '%' or t.place ilike '%' || q || '%' or t.extra ->> 'ate' ilike '%' || q || '%')
        and ((p_place is null and nm is null) or t.place_id = p_place or t.place ilike '%' || nm || '%')
        and not exists (select 1 from community_bans b where b.user_id = t.author and b.active)
        and not exists (select 1 from blocks z where z.user_id = uid and z.blocked = t.author)
      order by case when p_hot then t.likes else 0 end desc, t.created_at desc
      offset least(greatest(coalesce(p_from, 0), 0), 3000) limit 30) x;
  end if;
  return query
  select t.id, t.board, t.sub, t.extra, t.area, t.place, t.place_id, t.title, t.body, t.rating, t.lang,
    t.likes, t.comments, t.created_at, t.author_name, t.author_flag, case when uid is not null then t.author end, coalesce(t.author = uid, false),
    uid is not null and exists (select 1 from post_likes l where l.post_id = t.id and l.user_id = uid), t.best_comment, a.j
  from posts t
  left join lateral (
    select jsonb_build_object('id', c.id, 'name', c.author_name, 'flag', c.author_flag, 'body', left(c.body, 200), 'at', c.created_at) as j
    from comments c
    where t.board = 'ask' and c.post_id = t.id and not c.hidden
      and not exists (select 1 from blocks z where z.user_id = uid and z.blocked = c.author)
    order by coalesce(c.id = t.best_comment, false) desc, c.created_at limit 1) a on true
  where t.id = any (ids)
  order by case when p_hot then t.likes else 0 end desc, t.created_at desc;
end $$;
revoke all on function public.board_posts(text, text, text, boolean, int, text, text, text) from public;
grant execute on function public.board_posts(text, text, text, boolean, int, text, text, text) to anon, authenticated;

-- 질문한 사람이 도움이 된 답을 고름 (null이면 고른 것을 거둠)
create or replace function public.pick_answer(p_post bigint, p_comment bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'login'; end if;
  if p_comment is not null and not exists (select 1 from comments c where c.id = p_comment and c.post_id = p_post and not c.hidden) then raise exception 'gone'; end if;
  update posts set best_comment = p_comment where id = p_post and author = auth.uid() and board = 'ask';
  if not found then raise exception 'forbidden'; end if;
end $$;
revoke all on function public.pick_answer(bigint, bigint) from public, anon;
grant execute on function public.pick_answer(bigint, bigint) to authenticated;
