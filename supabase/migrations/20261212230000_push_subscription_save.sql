-- Uložení odběru push notifikací tohoto telefonu přihlášenému členovi.
-- Když telefon dřív používal někdo jiný z rodiny, odběr se převede na aktuálního
-- (běžný upsert by to kvůli RLS „jen já“ nedovolil a telefon by zůstal cizí).
create function save_push_subscription(p_endpoint text, p_p256dh text, p_auth text) returns void
language sql security definer set search_path = public as $$
  insert into push_subscriptions (endpoint, member_id, p256dh, auth)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update
    set member_id = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth;
$$;
revoke execute on function save_push_subscription(text, text, text) from anon;
