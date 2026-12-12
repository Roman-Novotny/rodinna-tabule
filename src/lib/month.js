// Měsíční kalendář: mřížka dní a narozeniny. Čisté funkce, dají se testovat.
import { addDays, fromDay, toDay, weekStart } from "./dates.js";

export const MONTHS = ["Leden", "Únor", "Březen", "Duben", "Květen", "Červen", "Červenec", "Srpen", "Září", "Říjen", "Listopad", "Prosinec"];

// Mřížka měsíce: dny od pondělí před 1. dnem, celé týdny, aspoň 5 řádků.
// month = 0–11. Vrací pole dní "RRRR-MM-DD".
export function monthGrid(year, month) {
  const first = toDay(new Date(year, month, 1));
  const start = weekStart(first);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset = Math.round((fromDay(first) - fromDay(start)) / 86400000);
  const weeks = Math.max(5, Math.ceil((offset + daysInMonth) / 7));
  return Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
}

// Posun o N měsíců (přes přelom roku): { year, month }
export function shiftMonth(year, month, count) {
  const date = new Date(year, month + count, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

// Den narozenin v daném roce: "RRRR-MM-DD".
// Kdo se narodil 29. 2., slaví v nepřestupném roce 28. 2.
export function birthdayInYear(birthDate, year) {
  const [, month, date] = birthDate.split("-").map(Number);
  const isLeap = new Date(year, 1, 29).getMonth() === 1;
  if (month === 2 && date === 29 && !isLeap) return `${year}-02-28`;
  return `${year}-${String(month).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
}

// Narozeniny v daný den: [{ ...birthday, age }]
export function birthdaysOnDay(birthdays, day) {
  const year = Number(day.slice(0, 4));
  return birthdays
    .filter((b) => Number(b.birth_date.slice(0, 4)) <= year && birthdayInYear(b.birth_date, year) === day)
    .map((b) => ({ ...b, age: year - Number(b.birth_date.slice(0, 4)) }));
}

// Nejbližší narozeniny po dnešku (pro připomínku den předem)
export function nextBirthday(birthDate, today) {
  const year = Number(today.slice(0, 4));
  const thisYear = birthdayInYear(birthDate, year);
  return thisYear > today ? thisYear : birthdayInYear(birthDate, year + 1);
}
