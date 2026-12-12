// Testy logiky: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, isoWeekday, weekStart } from "./dates.js";
import { tasksForDay, weeklyPoints } from "./tasks.js";
import { groupByDay, fromDbEvent } from "./events.js";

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
