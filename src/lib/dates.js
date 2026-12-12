// Práce s datem. Den ukládáme jako text "RRRR-MM-DD" v místním čase.

export const WEEKDAYS_SHORT = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"];

// Date -> "2026-12-12"
export function toDay(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// "2026-12-12" -> Date (o půlnoci místního času)
export function fromDay(day) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(day, count) {
  const date = fromDay(day);
  date.setDate(date.getDate() + count);
  return toDay(date);
}

// Den v týdnu: 1 = pondělí ... 7 = neděle
export function isoWeekday(day) {
  return ((fromDay(day).getDay() + 6) % 7) + 1;
}

// Pondělí aktuálního týdne
export function weekStart(day) {
  return addDays(day, 1 - isoWeekday(day));
}

// "sobota 12. prosince"
export function formatLongDate(date) {
  return date.toLocaleDateString("cs-CZ", { weekday: "long", day: "numeric", month: "long" });
}

// "17:05"
export function formatTime(value) {
  return new Date(value).toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit" });
}

// "Dnes" / "Zítra" / "pondělí 14. 12."
export function dayLabel(day, today) {
  if (day === today) return "Dnes";
  if (day === addDays(today, 1)) return "Zítra";
  return fromDay(day).toLocaleDateString("cs-CZ", { weekday: "long", day: "numeric", month: "numeric" });
}
