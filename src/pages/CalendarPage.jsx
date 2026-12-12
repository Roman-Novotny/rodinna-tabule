// Mobil: kalendář – přepínač Týden (seznam na 14 dní, výchozí) / Měsíc (mřížka s nálepkami).
// Nová událost se přidává tlačítkem + (EventForm ve spodním panelu).
import { useState } from "react";
import * as api from "../api.js";
import { useFamily } from "../family.jsx";
import { useCalendar } from "../lib/useCalendar.js";
import { toDay, dayLabel } from "../lib/dates.js";
import { SectionTitle, useConfirm } from "../components/ui.jsx";
import EventItem from "../components/EventItem.jsx";
import MonthCalendar from "../components/MonthCalendar.jsx";

export default function CalendarPage() {
  const [view, setView] = useState("week"); // "week" | "month"

  const switcher = (
    <div className="segmented" role="tablist" aria-label="Zobrazení kalendáře">
      <button role="tab" aria-selected={view === "week"} className={view === "week" ? "active" : ""} onClick={() => setView("week")}>Týden</button>
      <button role="tab" aria-selected={view === "month"} className={view === "month" ? "active" : ""} onClick={() => setView("month")}>Měsíc</button>
    </div>
  );

  if (view === "month") return <MonthCalendar switcher={switcher} />;

  return (
    <>
      <header className="month-head">
        <h1>Kalendář</h1>
        {switcher}
      </header>
      <DayList />
    </>
  );
}

// Seznam událostí po dnech (14 dní dopředu)
function DayList() {
  const { findMember } = useFamily();
  const today = toDay();
  const calendar = useCalendar(today, 14);
  const confirm = useConfirm();

  if (!calendar.loaded) return <p className="loading">Načítám…</p>;

  return (
    <>
      {calendar.googleError && <p className="note error">Google Kalendář: {calendar.googleError}</p>}

      {calendar.days.map(({ day, events }) => (
        <div key={day}>
          <SectionTitle>{dayLabel(day, today)}</SectionTitle>
          <section className="card">
            {events.length === 0 && <p className="empty">Nic naplánováno</p>}
            {events.map((event, i) => (
              <EventItem
                key={event.id || i}
                event={event}
                member={findMember(event.memberId)}
                onDelete={event.id ? async () => (await confirm(`Smazat událost „${event.title}“?`)) && api.deleteEvent(event.id).then(calendar.reloadOwn) : null}
              />
            ))}
          </section>
        </div>
      ))}
    </>
  );
}
