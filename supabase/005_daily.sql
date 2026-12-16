create extension if not exists pg_cron;
select cron.schedule('bayan-daily-snapshot','15 1 * * *',$job$select bayan_recovery.capture()$job$);