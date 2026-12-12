-- Upozornění jsou vidět i přímo v aplikaci (karta „Pro tebe“), každý jen svoje.
-- Pojistka pro případ, že push notifikace do telefonu nedojde.
create policy "jen moje" on notifications for select using (member_id = auth.uid());
alter publication supabase_realtime add table notifications;
