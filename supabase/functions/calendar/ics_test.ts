// Test převodu Google Kalendáře: deno test --allow-read supabase/functions
import { deepStrictEqual as assertEquals } from "node:assert";
import { parseIcs } from "./ics.ts";

const text = await Deno.readTextFile(new URL("../../../tests/fixtures/google-sample.ics", import.meta.url));

Deno.test("opakované, přesunuté, vynechané a celodenní události", () => {
  const events = parseIcs(text, new Date("2026-12-12T00:00:00+01:00"), new Date("2027-01-07T00:00:00+01:00"));
  const simple = events.map((e) => [e.title, e.start, e.allDay]);

  assertEquals(simple, [
    ["Trénink (přesunutý)", "2026-12-16T18:00:00.000Z", false], // výjimka místo 15. 12.
    ["Trénink", "2026-12-29T16:00:00.000Z", false], // 22. 12. je vynechaný (EXDATE)
    ["Trénink", "2027-01-05T16:00:00.000Z", false],
    ["Štědrý den", "2026-12-24", true],
    ["Zubař", "2026-12-13T09:00:00.000Z", false],
  ]);
});

Deno.test("staré události mimo období se nevrací", () => {
  const events = parseIcs(text, new Date("2026-12-12T00:00:00+01:00"), new Date("2026-12-14T00:00:00+01:00"));
  assertEquals(events.map((e) => e.title), ["Zubař"]);
});

Deno.test("dlouholetá opakovaná událost se ukáže i za mnoho let", () => {
  // Každé úterý od roku 2010 (přes 800 výskytů) – musí fungovat v libovolném měsíci
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT", "UID:dlouha@test",
    "DTSTART:20100105T170000Z", "DTEND:20100105T180000Z", "RRULE:FREQ=WEEKLY;BYDAY=TU",
    "SUMMARY:Kroužek", "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const events = parseIcs(ics, new Date("2031-03-01T00:00:00Z"), new Date("2031-04-01T00:00:00Z"));
  assertEquals(events.map((e) => e.start), [
    "2031-03-04T17:00:00.000Z", "2031-03-11T17:00:00.000Z", "2031-03-18T17:00:00.000Z", "2031-03-25T17:00:00.000Z",
  ]);
});
