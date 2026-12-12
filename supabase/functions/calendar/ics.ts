// Převod iCal (.ics) textu na jednoduchý seznam událostí v daném období.
// Umí i opakované události (např. "každé úterý trénink").
import ICAL from "npm:ical.js@2";

export type CalEvent = {
  title: string;
  start: string; // "2026-12-24" pro celodenní, jinak ISO čas
  end: string | null;
  allDay: boolean;
};

// Pojistky proti nekonečným opakováním. Výskyty se procházejí od začátku série,
// takže limit musí stačit i na dlouholeté série (denní událost 30 let ≈ 11 000 výskytů)
// – jinak by se v dalších měsících opakované události ztratily.
const MAX_STEPS = 50000;
const MAX_RESULTS = 1000;

export function parseIcs(text: string, from: Date, to: Date): CalEvent[] {
  const root = new ICAL.Component(ICAL.parse(text));

  // Časová pásma z kalendáře (Google posílá Europe/Prague)
  for (const tz of root.getAllSubcomponents("vtimezone")) {
    ICAL.TimezoneService.register(tz);
  }

  // Rozdělit na hlavní události a výjimky (přesunutý jeden výskyt opakované)
  // deno-lint-ignore no-explicit-any
  const masters = new Map<string, any>();
  // deno-lint-ignore no-explicit-any
  const exceptions: any[] = [];
  for (const comp of root.getAllSubcomponents("vevent")) {
    const ev = new ICAL.Event(comp);
    if (ev.isRecurrenceException()) exceptions.push(ev);
    else masters.set(ev.uid, ev);
  }
  for (const ex of exceptions) {
    const master = masters.get(ex.uid);
    if (master) master.relateException(ex);
    else masters.set(ex.uid + ex.recurrenceId, ex);
  }

  const rangeStart = ICAL.Time.fromJSDate(from, true);
  const rangeEnd = ICAL.Time.fromJSDate(to, true);
  const result: CalEvent[] = [];

  for (const ev of masters.values()) {
    if (ev.component.getFirstPropertyValue("status") === "CANCELLED") continue;

    if (!ev.isRecurring()) {
      if (overlaps(ev.startDate, ev.endDate, rangeStart, rangeEnd)) {
        result.push(toCalEvent(ev.summary, ev.startDate, ev.endDate));
      }
      continue;
    }

    const it = ev.iterator();
    for (let i = 0; i < MAX_STEPS && result.length < MAX_RESULTS; i++) {
      const next = it.next();
      if (!next || next.compare(rangeEnd) >= 0) break;
      const occ = ev.getOccurrenceDetails(next);
      if (overlaps(occ.startDate, occ.endDate, rangeStart, rangeEnd)) {
        result.push(toCalEvent(occ.item.summary, occ.startDate, occ.endDate));
      }
    }
  }

  return result;
}

// deno-lint-ignore no-explicit-any
function overlaps(start: any, end: any, from: any, to: any): boolean {
  const realEnd = end && end.compare(start) > 0 ? end : start;
  if (realEnd === start) return start.compare(from) >= 0 && start.compare(to) < 0;
  return start.compare(to) < 0 && realEnd.compare(from) > 0;
}

// deno-lint-ignore no-explicit-any
function toCalEvent(title: string, start: any, end: any): CalEvent {
  if (start.isDate) {
    return {
      title: title || "(bez názvu)",
      start: start.toString(),
      end: end ? end.toString() : null, // u celodenních je konec "den po"
      allDay: true,
    };
  }
  return {
    title: title || "(bez názvu)",
    start: start.toJSDate().toISOString(),
    end: end ? end.toJSDate().toISOString() : null,
    allDay: false,
  };
}
