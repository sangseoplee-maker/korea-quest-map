-- (실제 DB 이력에서 옮겨 적음, 2026-12-17) 업종에 시장·마트 추가
alter table public.merchants drop constraint if exists merchants_category_check;
alter table public.merchants add constraint merchants_category_check
  check (category in ('beauty','restaurant','cafe','shop','market','supermarket','mall','dutyfree','lodging','experience','pharmacy','hospital','other'));
