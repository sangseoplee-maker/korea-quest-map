-- 장소별 리뷰 게시판: 지도 위 모든 장소(큐레이션·관광공사·가맹점·공연장)마다 글과 댓글
-- 기존 게시판(posts·comments)을 그대로 쓰고 장소 id와 별점만 더함. 읽기는 누구나, 쓰기는 로그인 + 닉네임.
-- 별점은 리뷰 글에만, 한 사람이 한 장소에 별점 하나 (지우고 다시 쓸 수 있음).

alter table public.posts add column if not exists place_id text check (char_length(place_id) between 1 and 64);
alter table public.posts add column if not exists rating smallint check (rating between 1 and 5);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'posts_rating_review') then
    alter table public.posts add constraint posts_rating_review check (rating is null or kind = 'review');
  end if;
end $$;

create index if not exists posts_place_idx on public.posts (place_id, created_at desc) where place_id is not null;
create unique index if not exists posts_one_rating on public.posts (author, place_id) where rating is not null and place_id is not null;

-- 장소별 글 수·평균 별점 (숨김 글 제외). 한 번에 최대 200곳.
create or replace function public.place_review_stats(p_ids text[])
returns table (place_id text, posts int, ratings int, avg_rating numeric)
language sql stable security invoker set search_path = public as $$
  select p.place_id, count(*)::int, count(p.rating)::int, round(avg(p.rating), 1)
  from posts p
  where p.place_id = any (p_ids[1:200]) and not p.hidden
  group by p.place_id
$$;
grant execute on function public.place_review_stats(text[]) to anon, authenticated;
