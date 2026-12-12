// Logika úkolů – čisté funkce bez databáze (dají se snadno testovat).
import { isoWeekday } from "./dates.js";

// Patří úkol do daného dne?
export function isTaskForDay(task, day) {
  if (task.repeat === "daily") return true;
  if (task.repeat === "weekly") return task.week_days.includes(isoWeekday(day));

  // Jednorázový úkol:
  // - splněný dřív než dnes -> už nezobrazovat
  // - termín v budoucnu -> ještě nezobrazovat
  // - nesplněný po termínu -> zobrazovat dál (přenáší se)
  if (task.done_day && task.done_day < day) return false;
  if (task.due_date && task.due_date > day) return false;
  return true;
}

// Je úkol v daný den splněný?
export function isTaskDone(task, doneRows, day) {
  if (task.repeat === "none") return Boolean(task.done_day);
  return doneRows.some((row) => row.task_id === task.id && row.day === day);
}

// Úkoly pro daný den včetně informace "done"
export function tasksForDay(tasks, doneRows, day) {
  return tasks
    .filter((task) => isTaskForDay(task, day))
    .map((task) => ({ ...task, done: isTaskDone(task, doneRows, day) }));
}

// Body za týden: [{ member, points }] seřazené od nejvíc bodů
export function weeklyPoints(tasks, doneRows, members, fromDay) {
  const result = members.map((member) => ({ member, points: 0 }));

  for (const row of doneRows) {
    if (row.day < fromDay) continue;
    const task = tasks.find((t) => t.id === row.task_id);
    const entry = result.find((r) => r.member.id === row.done_by);
    if (task && entry) entry.points += task.points;
  }

  return result.sort((a, b) => b.points - a.points);
}
