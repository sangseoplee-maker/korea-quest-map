-- 되돌리기: 20261217041741_account_roles / 20261217041805_data_retention / 20261217041823_hardening
-- 반영 직전(2026-12-17) 실제 DB의 정의를 그대로 되살린다. 한 번에 실행 (트랜잭션).
-- 주의: profiles.account_type, admins.role·note, admin_log, report_devices.xp_banked 칸의 값은 사라진다.
--       가입 함수(signup)도 rollback/signup_before_20261217.ts 로 다시 배포해야 한다 (account_type 칸을 씀).
begin;

-- 3) hardening
drop index if exists public.activities_host_idx, public.activities_room_id_idx, public.activity_members_user_id_idx,
  public.blocks_blocked_idx, public.comments_author_idx, public.coupon_claims_user_id_idx, public.coupons_merchant_id_idx,
  public.merchants_owner_idx, public.messages_author_idx, public.post_likes_user_id_idx, public.push_subs_user_id_idx;
grant execute on function public.is_room_member(bigint) to public, anon;
drop policy if exists "coupons: public read approved" on public.coupons;
drop policy if exists "coupons: read" on public.coupons;
create policy "coupons: owner read" on public.coupons as permissive for select to authenticated using (((exists ( select 1
   from merchants m
  where ((m.id = coupons.merchant_id) and (m.owner = ( select auth.uid() as uid))))) or ( select is_admin() as is_admin)));
create policy "coupons: public read approved" on public.coupons as permissive for select to anon, authenticated
  using (((status = 'approved'::text) and (valid_to >= current_date)));
drop policy if exists "notices: read sent" on public.notices;
drop policy if exists "notices: read" on public.notices;
drop policy if exists "notices: admin insert" on public.notices;
drop policy if exists "notices: admin update" on public.notices;
drop policy if exists "notices: admin delete" on public.notices;
create policy "notices: admin all" on public.notices as permissive for all to authenticated
  using (( select is_admin() as is_admin)) with check (( select is_admin() as is_admin));
create policy "notices: read sent" on public.notices as permissive for select to anon, authenticated using ((status = 'sent'::text));

-- 2) data_retention
select cron.unschedule('purge-old-data') where exists (select 1 from cron.job where jobname = 'purge-old-data');
drop function if exists public.purge_old_data();
CREATE OR REPLACE FUNCTION public.my_report_xp(p_device uuid, p_secret text)
 RETURNS integer
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
begin
  if not exists (select 1 from report_devices where device_id = p_device
                 and secret_hash = encode(extensions.digest(p_secret, 'sha256'), 'hex')) then return 0; end if;
  return coalesce((select sum(r.xp) from live_reports r where r.device_id = p_device), 0)
       + coalesce((select sum(v.xp) from report_votes v where v.device_id = p_device), 0);
end $function$;
alter table public.report_devices drop column if exists xp_banked;

-- 1) account_roles
do $$ declare t text; begin
  foreach t in array array['admins','merchants','coupons','notices','community_bans','posts','comments','activities','messages','live_reports'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_admin_audit', t);
  end loop;
end $$;
drop function if exists public.admin_audit();
drop table if exists public.admin_log;
drop function if exists public.admin_users(text, text, int, int);
drop function if exists public.admin_set_account_type(uuid, text);
drop function if exists public.admin_set_admin(uuid, text, text);
drop function if exists public.admin_delete_user(uuid, text);
drop function if exists public.my_account();
drop function if exists public.is_owner();
drop policy if exists "live_reports: admin read" on public.live_reports;
drop policy if exists "live_reports: admin delete" on public.live_reports;
drop policy if exists "merchants: owner insert" on public.merchants;
create policy "merchants: owner insert" on public.merchants as permissive for insert to authenticated
  with check ((owner = ( select auth.uid() as uid)));

CREATE OR REPLACE FUNCTION public.admin_stats()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'users', (select count(*) from auth.users),
    'subs_info', (select count(*) from push_subs where info),
    'subs_ads', (select count(*) from push_subs where ads),
    'merchants_pending', (select count(*) from merchants where status = 'pending'),
    'merchants_approved', (select count(*) from merchants where status = 'approved'),
    'locations_pending', (select count(*) from merchants where loc_req is not null),
    'coupons_pending', (select count(*) from coupons where status = 'pending'),
    'presence_now', (select count(*) from presence where updated_at > now() - interval '10 minutes')
  );
end $function$;

CREATE OR REPLACE FUNCTION public.profiles_guard_username()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.username is distinct from old.username and auth.uid() is not null then
    raise exception 'username_fixed';
  end if;
  return new;
end $function$;
drop trigger if exists profiles_guard_username on public.profiles;
CREATE TRIGGER profiles_guard_username BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION profiles_guard_username();

CREATE OR REPLACE FUNCTION public.community_before_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
end $function$;

drop index if exists public.profiles_account_type_idx;
alter table public.profiles drop column if exists account_type;
alter table public.admins drop column if exists role, drop column if exists note, drop column if exists created_at;

delete from supabase_migrations.schema_migrations
 where name in ('account_roles', 'data_retention', 'hardening') and version >= '20261217';
commit;
