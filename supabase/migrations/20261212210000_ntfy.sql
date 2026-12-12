-- Upozornění přes aplikaci ntfy (spolehlivější než web push na některých telefonech).
-- Každý člen má vlastní tajný kanál (náhodný název), vidí ho jen on sám.
create table ntfy_topics (
  member_id  uuid primary key default auth.uid() references members on delete cascade,
  topic      text not null unique check (length(topic) >= 20),
  created_at timestamptz not null default now()
);
alter table ntfy_topics enable row level security;
create policy "jen ja" on ntfy_topics for all using (member_id = auth.uid()) with check (member_id = auth.uid());
