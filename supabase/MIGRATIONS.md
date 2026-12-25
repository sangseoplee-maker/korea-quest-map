# 데이터베이스 마이그레이션 안내

## 파일 이름 = 실제 DB 기록 번호
`supabase/migrations/`의 파일 이름 앞 번호는 실제 Supabase 프로젝트(korea-quest-map)의
`supabase_migrations.schema_migrations` 버전과 같아요. 예전 저장소 파일(`20261202_merchants.sql` 등)은
같은 내용을 DB 번호로 이름만 바꿨고, DB에는 있었지만 저장소에 없던 4개(`guards_allow_service`, `shops_in_function`,
`merchant_categories_market`, `merchant_deco`)는 DB 기록 그대로 옮겼어요. `community_policies`·`community_functions`는
내용이 `community_tables` 파일에 이미 들어 있어 번호만 맞춘 빈 파일이에요.

## 출시 준비로 새로 더한 것 (2026-12-17 실제 DB에 반영함, 가입 함수 version 2 배포)
| 파일 | 하는 일 |
|---|---|
| `20261217041741_account_roles.sql` | 일반 회원·가맹점 회원 구분(`profiles.account_type`), 총괄 관리자(`admins.role = owner`), 회원 관리 RPC, 관리 기록(`admin_log`) |
| `20261217041805_data_retention.sql` | 오래된 개인정보 매일 정리(`purge_old_data`, 매일 03:17 KST) |
| `20261217041823_hardening.sql` | 외래키 인덱스 11개, 쿠폰·소식 정책 정리, 불필요한 anon 실행 권한 회수 |

## 반영 순서 (1·2번은 2026-12-17 끝남)
1. 위 세 마이그레이션을 차례로 적용 — 끝남
2. 그다음 `signup` Edge Function 배포 (`account_type` 칸을 쓰므로 1번보다 먼저 배포하면 가입이 실패해요) — 끝남
3. 웹(콘솔) 배포 — 이 PR을 main에 병합하고 배포해야 `/biz` 가맹점 가입·`/admin` 회원 관리 화면이 보여요

되돌릴 때: `supabase/rollback/20261217_launch_ready_down.sql`을 실행하고, `signup` 함수는 `supabase/rollback/signup_before_20261217.ts`로 다시 배포
4. 첫 총괄 관리자 한 명은 SQL 편집기에서 직접 넣기:
   `insert into public.admins (user_id, role, note) values ('<사용자 uuid>', 'owner', '첫 총괄 관리자');`
   그 뒤로는 `/admin` → 회원 관리에서 임명·해제

## 정보 기여자·로컬 가이드 (2026-12-26 만듦, **실제 DB에는 아직 반영 전**)
`20261226000000_local_guides.sql` — 표 `local_tips`, `profiles`에 칸 7개, 함수 `submit_tip`·`area_tips`·`admin_guides`·`review_guide`·`review_tip`,
신고·통계 함수에 동네 정보 더하기. 있던 자료는 지우거나 바꾸지 않음. 앱은 이 표가 없으면 관련 화면을 숨기므로 순서는 상관없음.
임시 Postgres 16에 앞의 마이그레이션을 모두 돌린 뒤 권한·심사·신고·탈퇴까지 시험함. 되돌리기: `rollback/20261226_local_guides_down.sql`

## 역할
- **일반 회원**: 지도 앱에서 가입. 커뮤니티·리뷰·제보 가능, 가게 등록 불가
- **가맹점 회원**: `/biz`에서 가입. 가게·쿠폰 등록 가능, 커뮤니티 글·댓글·모임 만들기 불가(대화 메시지는 가능)
- **관리자 / 총괄 관리자**: `/admin`. 심사·신고·회원 관리. 관리자 임명·해제는 총괄 관리자만
