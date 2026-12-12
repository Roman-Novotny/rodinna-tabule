-- =====================================================================
--  Rodinná tabule – databáze
--  Spusť celý soubor v Supabase: SQL Editor -> New query -> Run
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Rodina a členové
-- ---------------------------------------------------------------------
create table families (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  join_code  text not null unique default upper(substr(md5(random()::text), 1, 6)),
  created_at timestamptz not null default now()
);

-- Každý přihlášený uživatel = jeden člen rodiny.
-- Tablet má vlastní účet s is_board = true (nezobrazuje se jako člověk).
create table members (
  id         uuid primary key references auth.users on delete cascade,
  family_id  uuid not null references families on delete cascade,
  name       text not null,
  color      text not null default '#4f7cff',
  is_board   boolean not null default false,
  created_at timestamptz not null default now()
);

-- Pomocná funkce: do jaké rodiny patří přihlášený uživatel.
-- security definer = obejde RLS, jinak by se politiky zacyklily.
create function my_family_id() returns uuid
language sql stable security definer set search_path = public as $$
  select family_id from members where id = auth.uid()
$$;

-- ---------------------------------------------------------------------
-- 2) Úkoly
--    repeat: 'none' = jednorázový, 'daily' = každý den, 'weekly' = vybrané dny
--    week_days: dny v týdnu 1 = pondělí ... 7 = neděle
-- ---------------------------------------------------------------------
create table tasks (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null default my_family_id() references families on delete cascade,
  title       text not null,
  assignee_id uuid references members on delete set null,   -- null = kdokoliv
  repeat      text not null default 'none' check (repeat in ('none', 'daily', 'weekly')),
  week_days   int[] not null default '{}',
  due_date    date,                                          -- jen pro jednorázové
  done_day    date,                                          -- jen pro jednorázové: kdy splněno
  points      int not null default 0,
  created_by  uuid default auth.uid(),
  created_at  timestamptz not null default now()
);

-- Záznam o splnění (pro opakované úkoly po dnech + body do žebříčku)
create table task_done (
  task_id   uuid not null references tasks on delete cascade,
  day       date not null,
  family_id uuid not null default my_family_id() references families on delete cascade,
  done_by   uuid references members on delete set null,
  done_at   timestamptz not null default now(),
  primary key (task_id, day)
);

-- ---------------------------------------------------------------------
-- 3) Seznamy (nákup, dárky, ...)
-- ---------------------------------------------------------------------
create table lists (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null default my_family_id() references families on delete cascade,
  name       text not null,
  emoji      text not null default '📝',
  sort       int not null default 0,
  created_at timestamptz not null default now()
);

create table list_items (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null default my_family_id() references families on delete cascade,
  list_id    uuid not null references lists on delete cascade,
  text       text not null,
  done       boolean not null default false,
  added_by   uuid default auth.uid(),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 4) Vlastní události (vedle Google Kalendáře)
-- ---------------------------------------------------------------------
create table events (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null default my_family_id() references families on delete cascade,
  title      text not null,
  starts_at  timestamptz not null,
  ends_at    timestamptz,
  all_day    boolean not null default false,
  member_id  uuid references members on delete set null,     -- null = celá rodina
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

-- Google Kalendář: tajná adresa iCal. Vidí ji jen její majitel.
create table calendar_feeds (
  id         uuid primary key default gen_random_uuid(),
  member_id  uuid not null default auth.uid() references members on delete cascade,
  name       text not null,
  ics_url    text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5) Vzkazy na nástěnce a jídelníček
-- ---------------------------------------------------------------------
create table messages (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null default my_family_id() references families on delete cascade,
  author_id  uuid default auth.uid() references members on delete set null,
  text       text not null,
  created_at timestamptz not null default now()
);

create table meals (
  family_id uuid not null default my_family_id() references families on delete cascade,
  day       date not null,
  text      text not null,
  primary key (family_id, day)
);

-- ---------------------------------------------------------------------
-- 6) Připomínky a push notifikace
-- ---------------------------------------------------------------------
create table reminders (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null default my_family_id() references families on delete cascade,
  member_id  uuid references members on delete cascade,      -- komu; null = všem
  text       text not null,
  remind_at  timestamptz not null,
  repeat     text not null default 'none' check (repeat in ('none', 'daily', 'weekly')),
  sent_at    timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create table push_subscriptions (
  endpoint   text primary key,
  member_id  uuid not null default auth.uid() references members on delete cascade,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

-- =====================================================================
--  Zabezpečení (Row Level Security): každý vidí jen data své rodiny
-- =====================================================================
alter table families           enable row level security;
alter table members            enable row level security;
alter table tasks              enable row level security;
alter table task_done          enable row level security;
alter table lists              enable row level security;
alter table list_items         enable row level security;
alter table events             enable row level security;
alter table calendar_feeds     enable row level security;
alter table messages           enable row level security;
alter table meals              enable row level security;
alter table reminders          enable row level security;
alter table push_subscriptions enable row level security;

create policy "cist rodinu" on families for select using (id = my_family_id());
create policy "upravit rodinu" on families for update using (id = my_family_id());

create policy "clenove rodiny" on members for select using (family_id = my_family_id());
create policy "upravit sebe"   on members for update using (id = auth.uid());

-- Stejná politika pro všechny "rodinné" tabulky
create policy "rodina" on tasks      for all using (family_id = my_family_id()) with check (family_id = my_family_id());
create policy "rodina" on task_done  for all using (family_id = my_family_id()) with check (family_id = my_family_id());
create policy "rodina" on lists      for all using (family_id = my_family_id()) with check (family_id = my_family_id());
create policy "rodina" on list_items for all using (family_id = my_family_id()) with check (family_id = my_family_id());
create policy "rodina" on events     for all using (family_id = my_family_id()) with check (family_id = my_family_id());
create policy "rodina" on messages   for all using (family_id = my_family_id()) with check (family_id = my_family_id());
create policy "rodina" on meals      for all using (family_id = my_family_id()) with check (family_id = my_family_id());
create policy "rodina" on reminders  for all using (family_id = my_family_id()) with check (family_id = my_family_id());

-- Soukromé věci: jen vlastník
create policy "jen ja" on calendar_feeds     for all using (member_id = auth.uid()) with check (member_id = auth.uid());
create policy "jen ja" on push_subscriptions for all using (member_id = auth.uid()) with check (member_id = auth.uid());

-- =====================================================================
--  Založení rodiny / připojení k rodině (volá aplikace po registraci)
-- =====================================================================
create function create_family(family_name text, member_name text, member_color text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  new_id uuid;
begin
  if exists (select 1 from members where id = auth.uid()) then
    raise exception 'Uživatel už v rodině je';
  end if;

  insert into families (name) values (family_name) returning id into new_id;
  insert into members (id, family_id, name, color) values (auth.uid(), new_id, member_name, member_color);

  -- výchozí seznamy
  insert into lists (family_id, name, emoji, sort) values
    (new_id, 'Nákup', '🛒', 0),
    (new_id, 'Domácnost', '🏠', 1);

  return new_id;
end $$;

create function join_family(code text, member_name text, member_color text, board boolean default false)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  fam_id uuid;
begin
  if exists (select 1 from members where id = auth.uid()) then
    raise exception 'Uživatel už v rodině je';
  end if;

  select id into fam_id from families where join_code = upper(trim(code));
  if fam_id is null then
    raise exception 'Neplatný kód rodiny';
  end if;

  insert into members (id, family_id, name, color, is_board)
  values (auth.uid(), fam_id, member_name, member_color, board);

  return fam_id;
end $$;

-- =====================================================================
--  Živé aktualizace (Realtime): změna v mobilu se hned ukáže na tabletu
-- =====================================================================
alter publication supabase_realtime add table
  tasks, task_done, lists, list_items, events, messages, meals, reminders, members;
