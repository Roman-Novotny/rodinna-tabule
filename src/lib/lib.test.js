// Testy logiky: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, isoWeekday, weekStart } from "./dates.js";
import { tasksForDay, weeklyPoints, upcomingTasks, groupByDueDate } from "./tasks.js";
import { groupByDay, fromDbEvent } from "./events.js";
import { vocative, plural, greeting, describeRepeat, lateLabel, countdown, shortCountdown } from "./texts.js";
import { describeWeather } from "./weather.js";

test("oslovení (5. pád)", () => {
  const cases = { Roman: "Romane", Ema: "Emo", Táta: "Táto", Máma: "Mámo", Petr: "Petře", Pavel: "Pavle",
    Marek: "Marku", Tomáš: "Tomáši", Ondřej: "Ondřeji", Patrik: "Patriku", Jiří: "Jiří", Lucie: "Lucie" };
  for (const [name, expected] of Object.entries(cases)) assert.equal(vocative(name), expected, name);
});

test("množné číslo, pozdrav a odpočty", () => {
  assert.deepEqual([1, 2, 4, 5, 0].map((n) => plural(n, "úkol", "úkoly", "úkolů")), ["úkol", "úkoly", "úkoly", "úkolů", "úkolů"]);
  assert.deepEqual([7, 13, 20].map(greeting), ["Dobré ráno", "Dobré odpoledne", "Dobrý večer"]);
  const now = new Date(2026, 11, 12, 13, 24);
  assert.equal(countdown(now, new Date(2026, 11, 12, 15, 0)), "za 1 h 36 min");
  assert.equal(countdown(now, new Date(2026, 11, 12, 13, 49)), "za 25 min");
  assert.equal(countdown(now, new Date(2026, 11, 12, 15, 24)), "za 2 h");
  assert.equal(shortCountdown(now, new Date(2026, 11, 12, 15, 0)), "za 1:36");
  assert.equal(shortCountdown(now, new Date(2026, 11, 12, 13, 30)), "za 6 min");
});

test("popisky úkolů", () => {
  assert.equal(describeRepeat({ repeat: "weekly", week_days: [6] }), "každou sobotu");
  assert.equal(describeRepeat({ repeat: "weekly", week_days: [3, 6] }), "st a so");
  assert.equal(describeRepeat({ repeat: "weekly", week_days: [1, 3, 5] }), "po, st a pá");
  assert.equal(describeRepeat({ repeat: "daily", week_days: [] }), "každý den");
  const late = (due) => lateLabel({ repeat: "none", done_day: null, due_date: due }, "2026-12-12");
  assert.equal(late("2026-12-11"), "od včera");
  assert.equal(late("2026-12-07"), "od pondělí");
  assert.equal(late("2026-12-03"), "od 3. 12.");
  assert.equal(late("2026-12-12"), ""); // termín dnes = ještě není po termínu
});

test("počasí: ikona a barva oblohy", () => {
  const icons = [0, 2, 3, 45, 61, 73, 81, 85, 95].map((c) => describeWeather(c).icon);
  assert.deepEqual(icons, ["slunce", "polojasno", "oblacno", "mlha", "dest", "snih", "dest", "snih", "bourka"]);
  assert.equal(describeWeather(3).sky, "zatazeno");
  assert.equal(describeWeather(0).sky, "jasno");
});

test("datumy", () => {
  assert.equal(isoWeekday("2026-12-14"), 1); // pondělí
  assert.equal(isoWeekday("2026-12-13"), 7); // neděle
  assert.equal(weekStart("2026-12-13"), "2026-12-07");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2027-03-28", 1), "2027-03-29"); // přechod na letní čas
});

const tasks = [
  { id: "a", title: "Ustlat", repeat: "daily", week_days: [], points: 1 },
  { id: "b", title: "Koš", repeat: "weekly", week_days: [1, 4], points: 5 },
  { id: "c", title: "Zavolat babičce", repeat: "none", week_days: [], due_date: "2026-12-10", done_day: null, points: 2 },
  { id: "d", title: "Dárky", repeat: "none", week_days: [], due_date: "2026-12-20", done_day: null, points: 0 },
  { id: "e", title: "Hotovo včera", repeat: "none", week_days: [], due_date: null, done_day: "2026-12-13", points: 3 },
  { id: "f", title: "Hotovo dnes", repeat: "none", week_days: [], due_date: null, done_day: "2026-12-14", points: 3 },
];
const done = [
  { task_id: "a", day: "2026-12-13", done_by: "m1" },
  { task_id: "a", day: "2026-12-14", done_by: "m2" },
  { task_id: "b", day: "2026-12-14", done_by: "m1" },
  { task_id: "f", day: "2026-12-14", done_by: "m1" },
  { task_id: "b", day: "2026-12-10", done_by: "m2" }, // minulý týden
];

test("úkoly na pondělí 14. 12.", () => {
  const list = tasksForDay(tasks, done, "2026-12-14");
  const ids = list.map((t) => t.id + (t.done ? "✓" : ""));
  assert.deepEqual(ids, ["a✓", "b✓", "c", "f✓"]);
});

test("úkoly na úterý 15. 12.", () => {
  const ids = tasksForDay(tasks, done, "2026-12-15").map((t) => t.id + (t.done ? "✓" : ""));
  assert.deepEqual(ids, ["a", "c"]);
});

test("nadcházející úkoly", () => {
  const future = [
    ...tasks,
    { id: "g", title: "Stromeček", repeat: "none", week_days: [], due_date: "2026-12-30", done_day: null, points: 0 },
    { id: "h", title: "Dárky zabalit", repeat: "none", week_days: [], due_date: "2026-12-20", done_day: null, points: 0 },
    { id: "i", title: "Hotovo dřív", repeat: "none", week_days: [], due_date: "2026-12-18", done_day: "2026-12-14", points: 0 },
  ];
  // jen budoucí, nesplněné, jednorázové; podle termínu
  assert.deepEqual(upcomingTasks(future, "2026-12-14").map((t) => t.id), ["d", "h", "g"]);
  // jen týden dopředu
  assert.deepEqual(upcomingTasks(future, "2026-12-14", 7).map((t) => t.id), ["d", "h"]);
  assert.deepEqual(upcomingTasks(future, "2026-12-14", 6).map((t) => t.id), ["d", "h"]); // 20. 12. je ještě uvnitř
  assert.deepEqual(upcomingTasks(future, "2026-12-14", 5).map((t) => t.id), []);
  // úkol s dnešním termínem patří do dneška, ne do nadcházejících
  assert.deepEqual(upcomingTasks(future, "2026-12-20").map((t) => t.id), ["g"]);

  const groups = groupByDueDate(upcomingTasks(future, "2026-12-14"));
  assert.deepEqual(groups.map((g) => [g.day, g.tasks.length]), [["2026-12-20", 2], ["2026-12-30", 1]]);
});

test("body za týden", () => {
  const members = [{ id: "m1" }, { id: "m2" }];
  const points = weeklyPoints(tasks, done, members, "2026-12-14");
  assert.deepEqual(points.map((p) => [p.member.id, p.points]), [["m1", 8], ["m2", 1]]);
});

test("události po dnech", () => {
  const events = [
    { title: "Vánoce", start: "2026-12-24", end: "2026-12-27", allDay: true },
    { title: "Zubař", start: new Date(2026, 11, 24, 9).toISOString(), end: new Date(2026, 11, 24, 10).toISOString(), allDay: false },
    { title: "Půlnoc", start: new Date(2026, 11, 25, 22).toISOString(), end: new Date(2026, 11, 26, 0).toISOString(), allDay: false },
    fromDbEvent({ id: 1, title: "Oslava", starts_at: new Date(2026, 11, 26).toISOString(), all_day: true }),
  ];
  const days = groupByDay(events, "2026-12-24", 4);
  assert.deepEqual(days.map((d) => d.events.map((e) => e.title)), [
    ["Vánoce", "Zubař"],
    ["Vánoce", "Půlnoc"],
    ["Vánoce", "Oslava"],
    [],
  ]);
});
