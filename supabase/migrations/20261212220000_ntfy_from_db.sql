-- Odesílání do ntfy.sh přímo z databáze (pg_net).
-- Edge funkce chodí ven přes sdílené IP adresy, na kterých má veřejný ntfy.sh
-- vyčerpaný denní limit zpráv; databáze má vlastní adresu.
-- Volá ji jen edge funkce send-reminders (service role), z aplikace ne.
create function send_ntfy(member_ids uuid[], title text, body text) returns int
language plpgsql security definer set search_path = public as $$
declare
  t record;
  sent int := 0;
begin
  for t in select topic from ntfy_topics where member_id = any(member_ids) loop
    perform net.http_post(
      url     := 'https://ntfy.sh/',
      body    := jsonb_build_object(
                   'topic', t.topic,
                   'title', title,
                   'message', body,
                   'priority', 4,
                   'click', 'https://roman-novotny.github.io/rodinna-tabule/'),
      headers := '{"Content-Type": "application/json"}'::jsonb
    );
    sent := sent + 1;
  end loop;
  return sent;
end $$;

revoke execute on function send_ntfy(uuid[], text, text) from public, anon, authenticated;
