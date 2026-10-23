-- Optional: the code-freeze push reminder for phones with the app closed.
-- Run AFTER deploying the push Edge Function (see README > Push notifications).
-- Replace the three placeholders first:
--   YOUR-PROJECT   your project ref (from the project URL)
--   YOUR-ANON-KEY  Project Settings > API > anon public key
--   YOUR-CRON-SECRET  the same value you set with: supabase secrets set CRON_SECRET=...
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('freeze-reminder') where exists (select 1 from cron.job where jobname = 'freeze-reminder');
select cron.schedule('freeze-reminder', '* * * * *', $$
  select net.http_post(
    url := 'https://YOUR-PROJECT.supabase.co/functions/v1/push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer YOUR-ANON-KEY',
      'x-cron-secret', 'YOUR-CRON-SECRET'
    ),
    body := '{"kind":"freeze"}'::jsonb
  )
$$);

-- After the event: select cron.unschedule('freeze-reminder');
