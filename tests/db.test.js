// Testy databáze: spustí migraci v PGlite (Postgres ve WebAssembly)
// a ověří, že rodiny vidí jen svá data (Row Level Security).
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";

// Všechny migrace v pořadí podle názvu (jako je spouští Supabase)
const MIGRATIONS = new URL("../supabase/migrations/", import.meta.url);

const ROMAN = "11111111-1111-1111-1111-111111111111";
const TABLET = "22222222-2222-2222-2222-222222222222";
const CIZI = "33333333-3333-3333-3333-333333333333";

let db;

// Spustí SQL jako přihlášený uživatel (role "authenticated" jako v Supabase)
async function as(userId, sql) {
  await db.exec(`set app.uid = '${userId}'; set role authenticated;`);
  try {
    return (await db.query(sql)).rows;
  } finally {
    await db.exec("reset role");
  }
}

before(async () => {
  db = new PGlite();
  // Napodobení toho, co Supabase poskytuje
  await db.exec(`
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    create publication supabase_realtime;
    create role authenticated;
    create role anon;
    grant usage on schema auth to authenticated;
    -- Jako v Supabase: nové tabulky a funkce mají práva automaticky (migrace je můžou odebrat)
    alter default privileges in schema public grant all on tables to authenticated;
    alter default privileges in schema public grant execute on functions to authenticated, anon;
  `);
  for (const file of fs.readdirSync(MIGRATIONS).sort()) {
    await db.exec(fs.readFileSync(new URL(file, MIGRATIONS), "utf8"));
  }
  await db.exec(`
    grant all on all tables in schema public to authenticated;
    insert into auth.users values ('${ROMAN}'), ('${TABLET}'), ('${CIZI}');
  `);

  await as(ROMAN, `select create_family('Novákovi', 'Roman', '#3b82f6')`);
  const [{ join_code }] = (await db.query("select join_code from families")).rows;
  await as(TABLET, `select join_family('${join_code.toLowerCase()}', 'Tabule', '#000', true)`);
  await as(CIZI, `select create_family('Jiná rodina', 'Cizí', '#22c55e')`);
});

test("založení rodiny vytvoří výchozí seznamy", async () => {
  const lists = await as(ROMAN, "select name from lists order by sort");
  assert.deepEqual(lists.map((l) => l.name), ["Nákup", "Domácnost"]);
});

test("tablet se připojí kódem a je označený jako tabule", async () => {
  const members = await as(TABLET, "select name, is_board from members order by created_at");
  assert.deepEqual(members, [
    { name: "Roman", is_board: false },
    { name: "Tabule", is_board: true },
  ]);
});

test("úkol vidí celá rodina, ale ne cizí rodina", async () => {
  await as(ROMAN, `insert into tasks (title, repeat, week_days, points) values ('Vynést koš', 'weekly', '{1,4}', 5)`);
  assert.equal((await as(TABLET, "select * from tasks")).length, 1);
  assert.equal((await as(CIZI, "select * from tasks")).length, 0);
});

test("do cizí rodiny nejde zapisovat", async () => {
  const [{ family_id }] = (await db.query(`select family_id from members where id = '${ROMAN}'`)).rows;
  await assert.rejects(
    as(CIZI, `insert into tasks (title, family_id) values ('Hack', '${family_id}')`),
    /row-level security/
  );
});

test("cizí člen nemůže přejmenovat někoho jiného", async () => {
  await as(CIZI, `update members set name = 'Hacknuto' where id = '${ROMAN}'`);
  const [{ name }] = (await db.query(`select name from members where id = '${ROMAN}'`)).rows;
  assert.equal(name, "Roman");
});

test("adresu Google Kalendáře vidí jen její majitel", async () => {
  await as(ROMAN, `insert into calendar_feeds (name, ics_url) values ('Můj', 'https://tajna-adresa')`);
  assert.equal((await as(ROMAN, "select * from calendar_feeds")).length, 1);
  assert.equal((await as(TABLET, "select * from calendar_feeds")).length, 0);
});

test("neplatný kód rodiny a dvojí připojení vyhodí chybu", async () => {
  await assert.rejects(as(CIZI, `select join_family('XXXXXX', 'x', '#000')`), /už v rodině/);
  await assert.rejects(as(ROMAN, `select create_family('Další', 'Roman', '#000')`), /už v rodině/);
});

test("jídelníček: jeden záznam na den (upsert)", async () => {
  await as(ROMAN, `insert into meals (day, text) values ('2026-12-24', 'Kapr')`);
  await as(ROMAN, `insert into meals (day, text) values ('2026-12-24', 'Řízek')
                   on conflict (family_id, day) do update set text = excluded.text`);
  const meals = await as(TABLET, "select text from meals");
  assert.deepEqual(meals, [{ text: "Řízek" }]);
});

test("narozeniny vidí celá rodina, cizí rodina ne", async () => {
  await as(ROMAN, `insert into birthdays (name, birth_date) values ('Táta', '1981-12-18')`);
  assert.deepEqual(await as(TABLET, "select name, birth_date::text as d from birthdays"), [{ name: "Táta", d: "1981-12-18" }]);
  assert.equal((await as(CIZI, "select * from birthdays")).length, 0);

  const [{ family_id }] = (await db.query(`select family_id from members where id = '${ROMAN}'`)).rows;
  await assert.rejects(
    as(CIZI, `insert into birthdays (name, birth_date, family_id) values ('Hack', '2000-01-01', '${family_id}')`),
    /row-level security/
  );
  await as(CIZI, "delete from birthdays");
  assert.equal((await as(ROMAN, "select * from birthdays")).length, 1);
});

test("událost si pamatuje ručně vybranou nálepku, připomínka jde opakovat každý rok", async () => {
  await as(ROMAN, `insert into events (title, starts_at, sticker) values ('Prohlídka', now(), 'zubar'), ('Kino', now(), null)`);
  const events = await as(TABLET, "select title, sticker from events order by title");
  assert.deepEqual(events, [{ title: "Kino", sticker: null }, { title: "Prohlídka", sticker: "zubar" }]);

  await as(ROMAN, `insert into reminders (text, remind_at, repeat) values ('Zítra má narozeniny Táta', now(), 'yearly')`);
  await assert.rejects(as(ROMAN, `insert into reminders (text, remind_at, repeat) values ('x', now(), 'monthly')`), /check/);
});

test("úkol upraví jen zadavatel, odškrtnout ho může kdokoliv z rodiny", async () => {
  const [{ id: tabletId }] = await as(TABLET, "select id from members where is_board");
  const [{ id }] = await as(ROMAN, `insert into tasks (title, assignee_id) values ('Zalít', '${tabletId}') returning id`);

  await assert.rejects(as(TABLET, `update tasks set title = 'Jinak' where id = '${id}'`), /jen ten, kdo ho zadal/);
  await as(TABLET, `update tasks set done_day = '2026-12-12' where id = '${id}'`); // odškrtnutí smí
  await as(ROMAN, `update tasks set title = 'Zalít kytky', points = 2 where id = '${id}'`);
  const [task] = await as(ROMAN, `select title, points, done_day::text as d from tasks where id = '${id}'`);
  assert.deepEqual(task, { title: "Zalít kytky", points: 2, d: "2026-12-12" });

  await assert.rejects(as(TABLET, `update tasks set created_by = '${TABLET}' where id = '${id}'`), /Zadavatele/);
  await assert.rejects(as(TABLET, `insert into tasks (title, created_by) values ('Podvrh', '${ROMAN}')`), /row-level security/);
});

test("úkol smaže jen zadavatel nebo ten, komu patří", async () => {
  const [{ id: forRoman }] = await as(TABLET, `insert into tasks (title, assignee_id) values ('Pro Romana', '${ROMAN}') returning id`);
  const [{ id: forAnyone }] = await as(TABLET, `insert into tasks (title) values ('Pro kohokoliv') returning id`);
  const [{ id: byRoman }] = await as(ROMAN, `insert into tasks (title) values ('Romanův') returning id`);

  await as(TABLET, `delete from tasks where id = '${byRoman}'`); // tablet ho nezadal ani nedostal -> nic
  assert.equal((await as(ROMAN, `select * from tasks where id = '${byRoman}'`)).length, 1);

  await as(ROMAN, `delete from tasks where id = '${forAnyone}'`); // „kdokoliv“ smaže jen zadavatel
  assert.equal((await as(ROMAN, `select * from tasks where id = '${forAnyone}'`)).length, 1);

  await as(ROMAN, `delete from tasks where id = '${forRoman}'`); // adresát smí
  assert.equal((await as(ROMAN, `select * from tasks where id = '${forRoman}'`)).length, 0);
  await as(TABLET, `delete from tasks where id = '${forAnyone}'`); // zadavatel smí
  assert.equal((await as(ROMAN, `select * from tasks where id = '${forAnyone}'`)).length, 0);
});

test("adresát dostane upozornění na nový, přeřazený a upravený úkol i na událost", async () => {
  await db.exec("delete from notifications");
  const [{ id: tabletId }] = await as(TABLET, "select id from members where is_board");

  const [{ id }] = await as(ROMAN, `insert into tasks (title, assignee_id, due_date) values ('Vynést koš', '${tabletId}', '2026-12-14') returning id`);
  await as(ROMAN, `insert into tasks (title, assignee_id) values ('Sám sobě', '${ROMAN}')`); // sám sobě -> nic
  await as(ROMAN, `insert into tasks (title) values ('Kdokoliv')`); // nikomu -> nic
  await as(TABLET, `update tasks set done_day = '2026-12-12' where id = '${id}'`); // odškrtnutí -> nic
  await as(ROMAN, `update tasks set title = 'Vynést tříděný koš' where id = '${id}'`);
  await as(ROMAN, `insert into events (title, starts_at, member_id) values ('Zubař', '2026-12-15 08:30+01', '${tabletId}')`);

  // Pořadí nehraje roli (časy vzniku můžou být stejné)
  const notes = (await db.query("select member_id, title, body from notifications")).rows;
  const sorted = notes.map((n) => [n.member_id === tabletId, n.title, n.body]).sort((a, b) => a[2].localeCompare(b[2]));
  assert.deepEqual(sorted, [
    [true, "Nový úkol pro tebe", "Vynést koš · do 14. 12. · zadal(a) Roman"],
    [true, "Úkol byl upraven", "Vynést tříděný koš · do 14. 12. · zadal(a) Roman"],
    [true, "Nová událost v kalendáři", "Zubař · 15. 12. 8:30 · přidal(a) Roman"],
  ].sort((a, b) => a[2].localeCompare(b[2])));
  assert.equal((await as(ROMAN, "select * from notifications")).length, 0); // z aplikace nečitelné
});

test("zkušební upozornění přijde jen mně", async () => {
  await db.exec("delete from notifications");
  await as(ROMAN, "select send_test_notification()");
  const notes = (await db.query("select member_id, title from notifications")).rows;
  assert.deepEqual(notes, [{ member_id: ROMAN, title: "Zkušební upozornění" }]);
});

test("svoje upozornění vidím v aplikaci, cizí ne", async () => {
  await db.exec("delete from notifications");
  const [{ id: tabletId }] = await as(TABLET, "select id from members where is_board");
  await as(ROMAN, `insert into tasks (title, assignee_id) values ('Pro tablet', '${tabletId}')`);
  assert.equal((await as(TABLET, "select title from notifications")).length, 1);
  assert.equal((await as(ROMAN, "select title from notifications")).length, 0);
  assert.equal((await as(CIZI, "select title from notifications")).length, 0);
});

test("ntfy kanál vidí a mění jen jeho majitel", async () => {
  await as(ROMAN, `insert into ntfy_topics (topic) values ('rodinna-tabule-tajnykanal12345')`);
  assert.deepEqual(await as(ROMAN, "select topic from ntfy_topics"), [{ topic: "rodinna-tabule-tajnykanal12345" }]);
  assert.equal((await as(TABLET, "select * from ntfy_topics")).length, 0);
  await as(TABLET, "delete from ntfy_topics");
  assert.equal((await as(ROMAN, "select * from ntfy_topics")).length, 1);
  await assert.rejects(as(ROMAN, `update ntfy_topics set topic = 'kratky'`), /check/);
});

test("send_ntfy smí volat jen server, ne aplikace", async () => {
  await assert.rejects(as(ROMAN, `select send_ntfy(array['${ROMAN}']::uuid[], 'x', 'y')`), /permission denied/);
});

test("odběr notifikací telefonu převezme ten, kdo je na něm přihlášený", async () => {
  await as(ROMAN, `select save_push_subscription('https://push.example/telefon1', 'klic', 'auth')`);
  assert.equal((await as(ROMAN, "select * from push_subscriptions where endpoint = 'https://push.example/telefon1'")).length, 1);

  // Na stejném telefonu se přihlásí tablet (jiný člen) -> odběr je teď jeho
  await as(TABLET, `select save_push_subscription('https://push.example/telefon1', 'novy', 'auth2')`);
  assert.equal((await as(ROMAN, "select * from push_subscriptions where endpoint = 'https://push.example/telefon1'")).length, 0);
  const [row] = await as(TABLET, "select p256dh from push_subscriptions where endpoint = 'https://push.example/telefon1'");
  assert.equal(row.p256dh, "novy");
  await assert.rejects(as(ROMAN, `update push_subscriptions set member_id = '${ROMAN}'`).then(async () => {
    if ((await as(ROMAN, "select * from push_subscriptions where endpoint = 'https://push.example/telefon1'")).length === 0) throw new Error("nezmeneno");
  }), /nezmeneno/);
});
