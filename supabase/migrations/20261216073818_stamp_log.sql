-- 스탬프 찍은 기록(장소 id → 이름·지역·날짜): 로그인하면 다른 기기에서도 '내 스탬프'에 보이게
alter table public.profiles add column if not exists stamp_log jsonb not null default '{}';
