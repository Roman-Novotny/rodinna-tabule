// Sjednocení událostí z Google Kalendáře a z naší databáze
// a jejich rozdělení po dnech.
import { toDay, addDays } from "./dates.js";

// Událost z tabulky "events" -> stejný tvar jako z Google Kalendáře
export function fromDbEvent(row) {
  if (row.all_day) {
    const day = toDay(new Date(row.starts_at));
    return { id: row.id, title: row.title, start: day, end: addDays(day, 1), allDay: true, memberId: row.member_id, sticker: row.sticker };
  }
  return { id: row.id, title: row.title, start: row.starts_at, end: row.ends_at, allDay: false, memberId: row.member_id, sticker: row.sticker };
}

// Probíhá událost v daný den?
export function isOnDay(event, day) {
  if (event.allDay) {
    const end = event.end || addDays(event.start, 1); // konec je "den po"
    return event.start <= day && day < end;
  }
  const startDay = toDay(new Date(event.start));
  const endDay = event.end ? toDay(new Date(new Date(event.end).getTime() - 1)) : startDay;
  return startDay <= day && day <= endDay;
}

// [{ day, events }] pro zadaný počet dní od "fromDay"
export function groupByDay(events, fromDay, dayCount) {
  const result = [];
  for (let i = 0; i < dayCount; i++) {
    const day = addDays(fromDay, i);
    const dayEvents = events.filter((e) => isOnDay(e, day)).sort(compareEvents);
    result.push({ day, events: dayEvents });
  }
  return result;
}

// Celodenní první, pak podle času začátku
function compareEvents(a, b) {
  if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
  return new Date(a.start) - new Date(b.start);
}
