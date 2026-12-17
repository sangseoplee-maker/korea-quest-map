-- 정식 출시: Supabase 성능·보안 어드바이저 정리 (2026-12-17 결과 기준)

-- 외래 키 인덱스 (회원 탈퇴·글 지우기 때 표 전체를 훑지 않게)
create index if not exists activities_host_idx on public.activities (host);
create index if not exists activities_room_id_idx on public.activities (room_id);
create index if not exists activity_members_user_id_idx on public.activity_members (user_id);
create index if not exists blocks_blocked_idx on public.blocks (blocked);
create index if not exists comments_author_idx on public.comments (author);
create index if not exists coupon_claims_user_id_idx on public.coupon_claims (user_id);
create index if not exists coupons_merchant_id_idx on public.coupons (merchant_id);
create index if not exists merchants_owner_idx on public.merchants (owner);
create index if not exists messages_author_idx on public.messages (author);
create index if not exists post_likes_user_id_idx on public.post_likes (user_id);
create index if not exists push_subs_user_id_idx on public.push_subs (user_id);

-- 로그인 안 한 사람에게 필요 없는 함수 (방 멤버 확인은 로그인 사용자 정책에서만 씀)
-- (PUBLIC에도 실행 권한이 있어서 PUBLIC까지 회수하고 로그인 사용자에게만 다시 줌)
revoke execute on function public.is_room_member(bigint) from public, anon;
grant execute on function public.is_room_member(bigint) to authenticated, service_role;
-- is_admin()은 로그인 안 한 사람이 글을 읽을 때 정책 안에서 불리므로 그대로 둠 (항상 false)

-- 같은 동작에 정책이 둘이면 둘 다 매번 돎 → 로그인 사용자 읽기 정책을 하나로
drop policy if exists "coupons: owner read" on public.coupons;
drop policy if exists "coupons: public read approved" on public.coupons;
create policy "coupons: public read approved" on public.coupons for select to anon
  using (status = 'approved' and valid_to >= current_date);
create policy "coupons: read" on public.coupons for select to authenticated
  using ((status = 'approved' and valid_to >= current_date)
    or exists (select 1 from public.merchants m where m.id = coupons.merchant_id and m.owner = (select auth.uid()))
    or (select public.is_admin()));

drop policy if exists "notices: admin all" on public.notices;
drop policy if exists "notices: read sent" on public.notices;
create policy "notices: read sent" on public.notices for select to anon using (status = 'sent');
create policy "notices: read" on public.notices for select to authenticated using (status = 'sent' or (select public.is_admin()));
create policy "notices: admin insert" on public.notices for insert to authenticated with check ((select public.is_admin()));
create policy "notices: admin update" on public.notices for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "notices: admin delete" on public.notices for delete to authenticated using ((select public.is_admin()));
