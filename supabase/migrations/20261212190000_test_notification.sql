-- Zkušební upozornění sobě (tlačítko v aplikaci) – ověří, že notifikace do telefonu chodí.
-- Pošle ho edge funkce send-reminders do minuty.
create function send_test_notification() returns void language sql security definer set search_path = public as $$
  insert into notifications (family_id, member_id, title, body)
  select family_id, id, 'Zkušební upozornění', 'Když tohle vidíš, notifikace na tomhle telefonu fungují.'
  from members where id = auth.uid();
$$;
