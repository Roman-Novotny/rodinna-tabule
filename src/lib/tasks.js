// Logika úkolů – čisté funkce bez databáze (dají se snadno testovat).
import { isoWeekday, addDays } from "./dates.js";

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

// Nadcházející jednorázové úkoly (termín po dnešku, ještě nesplněné), seřazené podle termínu.
// "days" omezí, jak daleko dopředu se díváme (např. 7 = týden).
export function upcomingTasks(tasks, today, days = Infinity) {
  const last = Number.isFinite(days) ? addDays(today, days) : null;
  return tasks
    .filter((task) => task.repeat === "none" && !task.done_day && task.due_date > today)
    .filter((task) => !last || task.due_date <= last)
    .sort((a, b) => a.due_date.localeCompare(b.due_date));
}

// Seskupí úkoly podle termínu: [{ day, tasks }]
export function groupByDueDate(tasks) {
  const groups = [];
  for (const task of tasks) {
    const last = groups[groups.length - 1];
    if (last && last.day === task.due_date) last.tasks.push(task);
    else groups.push({ day: task.due_date, tasks: [task] });
  }
  return groups;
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
