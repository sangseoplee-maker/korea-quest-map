-- 주변 여행자: 동의한 사람의 아바타와 "동네"(약 500m 격자)만 저장. 정확한 좌표는 받지 않음.
create table if not exists public.presence (
  id uuid primary key,
  secret_hash text not null,
  area text not null,
  lat double precision not null,
  lon double precision not null,
  look jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists presence_area_time on public.presence (area, updated_at desc);

-- 테이블은 직접 못 건드리고 아래 함수로만
alter table public.presence enable row level security;
revoke all on public.presence from anon, authenticated;

-- 격자 반올림 (클라이언트가 보낸 값도 서버에서 한 번 더 뭉갬)
create or replace function public.presence_snap(v double precision, g double precision)
returns double precision language sql immutable as $$ select (floor(v / g) + 0.5) * g $$;

create or replace function public.upsert_presence(
  p_id uuid, p_secret text, p_area text, p_lat double precision, p_lon double precision, p_look jsonb
) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare h text := encode(extensions.digest(p_secret, 'sha256'), 'hex');
begin
  if length(p_secret) < 32 or length(p_area) > 32 or pg_column_size(p_look) > 2000 then
    raise exception 'invalid';
  end if;
  if p_lat not between 33 and 39 or p_lon not between 124 and 132 then
    raise exception 'outside korea';
  end if;
  insert into presence as pr (id, secret_hash, area, lat, lon, look, updated_at)
  values (p_id, h, p_area, presence_snap(p_lat, 0.0045), presence_snap(p_lon, 0.0057), p_look, now())
  on conflict (id) do update
    set area = excluded.area, lat = excluded.lat, lon = excluded.lon, look = excluded.look, updated_at = now()
    where pr.secret_hash = h;
  -- 오래된 줄 청소
  delete from presence where updated_at < now() - interval '1 hour';
end $$;

create or replace function public.leave_presence(p_id uuid, p_secret text) returns void
language sql security definer set search_path = public, extensions as $$
  delete from presence where id = p_id and secret_hash = encode(extensions.digest(p_secret, 'sha256'), 'hex');
$$;

create or replace function public.nearby_presence(p_area text)
returns table (id uuid, look jsonb, lat double precision, lon double precision)
language sql security definer stable set search_path = public as $$
  select id, look, lat, lon from presence
  where area = p_area and updated_at > now() - interval '10 minutes'
  order by updated_at desc limit 40;
$$;

revoke all on function public.upsert_presence, public.leave_presence, public.nearby_presence, public.presence_snap from public;
grant execute on function public.upsert_presence, public.leave_presence, public.nearby_presence to anon, authenticated;
