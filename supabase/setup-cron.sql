-- Run this in the Supabase SQL editor AFTER your first Vercel deployment.
-- Replace [YOUR_VERCEL_URL] and [YOUR_JOBS_DRAIN_SECRET] with real values.

-- Enable required extensions (may already be enabled on Pro plans)
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Drain the outbox every minute
select cron.schedule(
  'drain-outbox',
  '* * * * *',
  $$
  select net.http_post(
    url     := 'https://[YOUR_VERCEL_URL]/api/jobs/drain',
    headers := jsonb_build_object('X-Jobs-Secret', '[YOUR_JOBS_DRAIN_SECRET]')
  );
  $$
);

-- Watchdog: alert if outbox has stalled (more than 15 pending jobs older than 5 min)
-- Replace with your preferred alerting mechanism (webhook, email, etc.)
select cron.schedule(
  'outbox-watchdog',
  '*/5 * * * *',
  $$
  do $$
  declare stall_count int;
  begin
    select count(*) into stall_count
    from job_outbox
    where status = 'pending'
      and process_after < now() - interval '5 minutes';

    if stall_count > 15 then
      perform net.http_post(
        url     := 'https://[YOUR_VERCEL_URL]/api/jobs/drain',
        headers := jsonb_build_object('X-Jobs-Secret', '[YOUR_JOBS_DRAIN_SECRET]')
      );
    end if;
  end;
  $$ language plpgsql;
  $$
);
