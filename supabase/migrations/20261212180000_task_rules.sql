-- =====================================================================
--  Úkoly: kdo smí upravovat a mazat + upozornění adresátovi
-- =====================================================================

-- Mazat smí jen ten, kdo úkol zadal, nebo ten, komu je určený.
-- (Číst, přidávat a odškrtávat může dál celá rodina.)
drop policy "rodina" on tasks;
create policy "rodina cte" on tasks for select using (family_id = my_family_id());
create policy "rodina pridava" on tasks for insert
  with check (family_id = my_family_id() and created_by = auth.uid());
create policy "rodina odskrtava" on tasks for update
  using (family_id = my_family_id()) with check (family_id = my_family_id());
create policy "smaze zadavatel nebo adresat" on tasks for delete
  using (family_id = my_family_id() and (created_by = auth.uid() or assignee_id = auth.uid()));

-- Upravit (název, komu, opakování, termín, body) smí jen ten, kdo úkol zadal.
-- Odškrtnutí (done_day) smí kdokoliv z rodiny.
create function check_task_edit() returns trigger language plpgsql as $$
begin
  if auth.uid() is null then return new; end if; -- edge funkce (service role) smí vše
  if new.created_by is distinct from old.created_by then
    raise exception 'Zadavatele úkolu nejde změnit';
  end if;
  if old.created_by is distinct from auth.uid()
     and (new.title, new.assignee_id, new.repeat, new.week_days, new.due_date, new.points)
         is distinct from (old.title, old.assignee_id, old.repeat, old.week_days, old.due_date, old.points) then
    raise exception 'Úkol může upravit jen ten, kdo ho zadal';
  end if;
  return new;
end $$;

create trigger tasks_edit_check before update on tasks
  for each row execute function check_task_edit();

-- ---------------------------------------------------------------------
--  Upozornění (push) – posílá je edge funkce send-reminders každou minutu.
--  Z aplikace je nikdo nečte ani nezapisuje (RLS bez politik), plní je triggery.
-- ---------------------------------------------------------------------
create table notifications (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null references families on delete cascade,
  member_id  uuid not null references members on delete cascade,
  title      text not null,
  body       text not null,
  sent_at    timestamptz,
  created_at timestamptz not null default now()
);
alter table notifications enable row level security;

-- Jméno přihlášeného (pro text upozornění)
create function my_name() returns text language sql stable security definer set search_path = public as $$
  select coalesce((select name from members where id = auth.uid()), 'Někdo')
$$;

-- Nový / přeřazený / upravený úkol -> upozornit toho, komu patří (když to není on sám)
create function notify_task() returns trigger language plpgsql security definer set search_path = public as $$
declare
  heading text;
begin
  if new.assignee_id is null or new.assignee_id = auth.uid() then return new; end if;

  if tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id then
    heading := 'Nový úkol pro tebe';
  elsif (new.title, new.repeat, new.week_days, new.due_date, new.points)
        is distinct from (old.title, old.repeat, old.week_days, old.due_date, old.points) then
    heading := 'Úkol byl upraven';
  else
    return new; -- jen odškrtnutí, neupozorňovat
  end if;

  insert into notifications (family_id, member_id, title, body)
  values (new.family_id, new.assignee_id, heading,
          new.title || coalesce(' · do ' || to_char(new.due_date, 'FMDD. FMMM.'), '') || ' · zadal(a) ' || my_name());
  return new;
end $$;

create trigger tasks_notify after insert or update on tasks
  for each row execute function notify_task();

-- Nová událost pro konkrétního člena (zadaná někým jiným) -> upozornit ho
create function notify_event() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.member_id is null or new.member_id = auth.uid() then return new; end if;
  insert into notifications (family_id, member_id, title, body)
  values (new.family_id, new.member_id, 'Nová událost v kalendáři',
          new.title || ' · ' ||
          case when new.all_day then to_char(new.starts_at at time zone 'Europe/Prague', 'FMDD. FMMM.')
               else to_char(new.starts_at at time zone 'Europe/Prague', 'FMDD. FMMM. FMHH24:MI') end ||
          ' · přidal(a) ' || my_name());
  return new;
end $$;

create trigger events_notify after insert on events
  for each row execute function notify_event();
