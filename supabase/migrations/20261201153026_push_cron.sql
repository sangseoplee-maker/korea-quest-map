-- 15분마다 알림 발송기(Edge Function 'push') 호출. 헤더는 공개 anon 키.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('push-every-15min', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://zjoaqlbzpsafderfcnxq.supabase.co/functions/v1/push',
    headers := '{"Content-Type":"application/json","Authorization":"Bearer <anon key>"}'::jsonb,
    body := '{}'::jsonb, timeout_milliseconds := 60000) $$);
