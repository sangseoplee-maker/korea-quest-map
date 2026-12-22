-- (실제 DB 이력에서 옮겨 적음, 2026-12-17) 서비스 키(서버)·관리자는 가맹점·쿠폰 보호 규칙을 통과
create or replace function public.merchants_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.owner := auth.uid();
      new.status := 'pending';
      new.reject_reason := null; new.reviewed_at := null; new.biz_check := null;
    else
      new.owner := old.owner; new.status := old.status; new.reject_reason := old.reject_reason;
      new.reviewed_at := old.reviewed_at; new.biz_check := old.biz_check;
      if new.biz_no <> old.biz_no or new.category <> old.category then new.status := 'pending'; end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create or replace function public.coupons_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare m merchants;
begin
  select * into m from merchants where id = new.merchant_id;
  if not found then raise exception 'no merchant'; end if;
  if not public.ads_allowed(m.category) then raise exception 'ads not allowed for this category'; end if;
  if auth.uid() is not null and not public.is_admin() then
    if m.owner <> auth.uid() then raise exception 'forbidden'; end if;
    if m.status <> 'approved' then raise exception 'merchant not approved'; end if;
    new.status := 'pending';
    new.reject_reason := null;
  end if;
  return new;
end $$;
revoke all on function public.merchants_guard, public.coupons_guard from public, anon, authenticated;
