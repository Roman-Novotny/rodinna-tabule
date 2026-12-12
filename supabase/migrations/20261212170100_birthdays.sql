-- =====================================================================
--  Narozeniny: ukazují se v kalendáři každý rok v den narozenin s věkem
-- =====================================================================
create table birthdays (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null default my_family_id() references families on delete cascade,
  name       text not null,
  birth_date date not null,
  member_id  uuid references members on delete set null,     -- volitelně člen rodiny
  created_at timestamptz not null default now()
);

alter table birthdays enable row level security;
create policy "rodina" on birthdays for all using (family_id = my_family_id()) with check (family_id = my_family_id());

alter publication supabase_realtime add table birthdays;

-- Připomínky se nově můžou opakovat i každý rok ("Zítra má narozeniny …")
alter table reminders drop constraint reminders_repeat_check;
alter table reminders add constraint reminders_repeat_check check (repeat in ('none', 'daily', 'weekly', 'yearly'));
