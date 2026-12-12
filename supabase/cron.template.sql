-- =====================================================================
--  Spouštění připomínek každou minutu (pg_cron + pg_net)
--  Spouští ho automaticky GitHub Actions (deploy-supabase.yml), který doplní:
--    TVUJ-PROJEKT  -> ID projektu (z URL https://TVUJ-PROJEKT.supabase.co)
--    TVOJE-HESLO   -> stejný text jako CRON_SECRET u edge funkce
--  Ručně: nahraď hodnoty a spusť v SQL Editoru.
--  cron.schedule se stejným názvem úlohu jen přepíše, jde spouštět opakovaně.
--  Celé je to jeden příkaz (blok do), protože `supabase db query`
--  neumí poslat víc příkazů najednou.
-- =====================================================================
do $do$
begin
  create extension if not exists pg_cron;
  create extension if not exists pg_net;

  perform cron.schedule(
    'send-reminders',
    '* * * * *',
    $$
    select net.http_post(
      url     := 'https://TVUJ-PROJEKT.supabase.co/functions/v1/send-reminders',
      headers := '{"Content-Type": "application/json", "x-cron-secret": "TVOJE-HESLO"}'::jsonb,
      body    := '{}'::jsonb
    );
    $$
  );
end
$do$;

-- Zrušení: select cron.unschedule('send-reminders');
