// České texty: oslovení, množná čísla, popisky úkolů a odpočty.
// Čisté funkce bez UI, dají se snadno testovat.
import { addDays, fromDay, isoWeekday, WEEKDAYS_SHORT } from "./dates.js";

// Oslovení (5. pád) – jednoduchá pravidla pro běžná česká jména.
// Když si nevíme rady, vrátí jméno beze změny.
export function vocative(name) {
  const n = name.trim();
  if (!/[a-zá-ž]$/i.test(n)) return n;
  const lower = n.toLowerCase();

  if (lower.endsWith("a")) return n.slice(0, -1) + "o"; // Ema -> Emo, Táta -> Táto
  if (lower.endsWith("ek")) return n.slice(0, -2) + "ku"; // Marek -> Marku
  if (lower.endsWith("el")) return n.slice(0, -2) + "le"; // Pavel -> Pavle
  if (/[bcčdďfghklmnňpqrřsštťvwxzž]r$/i.test(n)) return n.slice(0, -1) + "ře"; // Petr -> Petře
  if (/[šžčřjc]$/i.test(n)) return n + "i"; // Tomáš -> Tomáši, Ondřej -> Ondřeji
  if (/[khg]$/i.test(n)) return n + "u"; // Patrik -> Patriku
  if (/[bdfmnprstvlz]$/i.test(n)) return n + "e"; // Roman -> Romane, Adam -> Adame
  return n; // Jiří, Lucie, …
}

// 1 úkol, 2 úkoly, 5 úkolů
export function plural(count, one, few, many) {
  if (count === 1) return one;
  if (count >= 2 && count <= 4) return few;
  return many;
}

// Pozdrav podle hodiny
export function greeting(hour) {
  if (hour < 10) return "Dobré ráno";
  if (hour < 18) return "Dobré odpoledne";
  return "Dobrý večer";
}

// "každou sobotu", "st a so", "po, st a pá"
const EVERY = ["každé pondělí", "každé úterý", "každou středu", "každý čtvrtek", "každý pátek", "každou sobotu", "každou neděli"];

export function describeRepeat(task) {
  if (task.repeat === "daily") return "každý den";
  if (task.repeat === "weekly") {
    const days = task.week_days;
    if (days.length === 1) return EVERY[days[0] - 1];
    const names = days.map((d) => WEEKDAYS_SHORT[d - 1].toLowerCase());
    return names.slice(0, -1).join(", ") + " a " + names[names.length - 1];
  }
  return "";
}

// Nesplněný jednorázový úkol po termínu: "od včera", "od pondělí", "od 3. 12."
const SINCE = ["od pondělí", "od úterý", "od středy", "od čtvrtka", "od pátku", "od soboty", "od neděle"];

export function lateLabel(task, today) {
  if (task.repeat !== "none" || task.done_day || !task.due_date || task.due_date >= today) return "";
  if (task.due_date === addDays(today, -1)) return "od včera";
  if (task.due_date > addDays(today, -7)) return SINCE[isoWeekday(task.due_date) - 1];
  const date = fromDay(task.due_date);
  return `od ${date.getDate()}. ${date.getMonth() + 1}.`;
}

// Odpočet do začátku: "za 1 h 36 min", "za 25 min", "teď"
export function countdown(from, to) {
  const minutes = Math.round((to - from) / 60000);
  if (minutes <= 0) return "teď";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `za ${m} min`;
  if (m === 0) return `za ${h} h`;
  return `za ${h} h ${m} min`;
}

// Krátký odpočet pro mobil: "za 1:36", "za 25 min"
export function shortCountdown(from, to) {
  const minutes = Math.max(0, Math.round((to - from) / 60000));
  if (minutes < 60) return `za ${minutes} min`;
  return `za ${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}
