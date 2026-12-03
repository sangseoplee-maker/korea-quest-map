-- 실시간 인기: 장소(관광지·식당·공연장) 좋아요 + 인기 게시글
-- 좋아요는 로그인 회원만, 한 장소에 한 번. 누가 눌렀는지는 본인만 보이고, 숫자만 공개.
-- 카카오 실시간 장소(k-…)는 정책상 이름·좌표를 저장할 수 없어 제외.

create table if not exists public.place_likes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  place_id text not null check (char_length(place_id) between 1 and 80 and place_id !~ '^k-'),
  area text not null check (char_length(area) <= 30),
  cat text not null check (cat in ('culture', 'view', 'show', 'nature', 'outdoor', 'food', 'fun', 'shop', 'service')),
  name jsonb not null check (octet_length(name::text) <= 600),
  lat double precision not null check (lat between 33 and 39),
  lon double precision not null check (lon between 124 and 132),
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);
create index if not exists place_likes_recent on public.place_likes (created_at desc);
create index if not exists place_likes_place on public.place_likes (place_id);
alter table public.place_likes enable row level security;

-- 공개 집계 (장소별 좋아요 수). 실시간 알림용으로 publication에 넣음
create table if not exists public.place_hot (
  place_id text primary key,
  area text not null,
  cat text not null,
  name jsonb not null,
  lat double precision not null,
  lon double precision not null,
  likes int not null default 0,
  last_at timestamptz not null default now()
);
alter table public.place_hot enable row level security;

-- 게시글 좋아요에도 시각 (최근 인기 계산)
alter table public.post_likes add column if not exists created_at timestamptz not null default now();
create index if not exists post_likes_recent on public.post_likes (created_at desc);

create or replace function public.place_like_before() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'login'; end if;
  if exists (select 1 from community_bans where user_id = uid) then raise exception 'banned'; end if;
  select count(*) into n from place_likes where user_id = uid and created_at > now() - interval '1 hour';
  if n >= 120 then raise exception 'slowdown'; end if;
  new.user_id := uid;
  new.created_at := now();
  return new;
end $$;

create or replace function public.place_like_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    -- 이름·위치는 처음 기록된 것을 유지
    insert into place_hot (place_id, area, cat, name, lat, lon, likes, last_at)
    values (new.place_id, new.area, new.cat, new.name, new.lat, new.lon, 1, now())
    on conflict (place_id) do update set likes = place_hot.likes + 1, last_at = now();
  else
    update place_hot set likes = greatest(likes - 1, 0), last_at = now() where place_id = old.place_id;
  end if;
  return null;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'place_likes_before') then
    create trigger place_likes_before before insert on public.place_likes for each row execute function public.place_like_before();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'place_likes_count') then
    create trigger place_likes_count after insert or delete on public.place_likes for each row execute function public.place_like_count();
  end if;
  if not exists (select 1 from pg_policies where tablename = 'place_likes' and policyname = 'place_likes: own') then
    create policy "place_likes: own" on public.place_likes for select to authenticated using (user_id = (select auth.uid()));
    create policy "place_likes: add" on public.place_likes for insert to authenticated with check (user_id = (select auth.uid()));
    create policy "place_likes: remove" on public.place_likes for delete to authenticated using (user_id = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'place_hot' and policyname = 'place_hot: read') then
    create policy "place_hot: read" on public.place_hot for select to anon, authenticated using (true);
  end if;
end $$;

-- 인기 장소: p_hours 가 있으면 그 시간 안에 받은 좋아요 순, 없으면 누적 순
create or replace function public.trending_places(p_area text default null, p_kind text default null, p_hours int default null, p_limit int default 20)
returns table (place_id text, area text, cat text, name jsonb, lat double precision, lon double precision, likes bigint, total int)
language sql stable security definer set search_path = public as $$
  with w as (
    select l.place_id, count(*) as n from place_likes l
    where p_hours is not null and l.created_at > now() - make_interval(hours => least(greatest(p_hours, 1), 24 * 365))
    group by l.place_id
  )
  select h.place_id, h.area, h.cat, h.name, h.lat, h.lon,
         case when p_hours is null then h.likes::bigint else coalesce(w.n, 0) end as likes, h.likes as total
  from place_hot h left join w on w.place_id = h.place_id
  where h.likes > 0
    and (p_area is null or h.area = p_area)
    and (p_kind is null or (p_kind = 'food' and h.cat = 'food') or (p_kind = 'sight' and h.cat <> 'food'))
    and (p_hours is null or w.n > 0)
  order by 7 desc, h.likes desc, h.last_at desc
  limit least(greatest(p_limit, 1), 50)
$$;

-- 인기 게시글: 그 시간 안에 받은 좋아요 순 (숨김 글 제외). 글 내용은 화면에서 따로 읽음 (읽기 권한 그대로)
create or replace function public.trending_posts(p_area text default null, p_hours int default null, p_limit int default 20)
returns table (post_id bigint, likes bigint)
language sql stable security definer set search_path = public as $$
  select p.id, case when p_hours is null then p.likes::bigint else count(l.post_id) end
  from posts p
  left join post_likes l on l.post_id = p.id and p_hours is not null and l.created_at > now() - make_interval(hours => least(greatest(coalesce(p_hours, 1), 1), 24 * 365))
  where not p.hidden and p.likes > 0 and (p_area is null or p.area = p_area)
  group by p.id
  having p_hours is null or count(l.post_id) > 0
  order by 2 desc, p.comments desc, p.created_at desc
  limit least(greatest(p_limit, 1), 50)
$$;

-- 내가 좋아요 누른 장소 (화면 표시용)
create or replace function public.my_place_likes(p_ids text[])
returns setof text language sql stable security invoker set search_path = public as $$
  select place_id from place_likes where user_id = auth.uid() and place_id = any(p_ids)
$$;

revoke all on function public.trending_places(text, text, int, int) from public;
revoke all on function public.trending_posts(text, int, int) from public;
grant execute on function public.trending_places(text, text, int, int) to anon, authenticated;
grant execute on function public.trending_posts(text, int, int) to anon, authenticated;
grant execute on function public.my_place_likes(text[]) to authenticated;
revoke execute on function public.place_like_before() from public, anon, authenticated;
revoke execute on function public.place_like_count() from public, anon, authenticated;

-- 실시간: 장소 집계와 게시글(좋아요 수 변화)
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'place_hot') then
    alter publication supabase_realtime add table public.place_hot;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'posts') then
    alter publication supabase_realtime add table public.posts;
  end if;
end $$;
