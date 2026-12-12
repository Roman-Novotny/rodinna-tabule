// Mobil: kalendář na 14 dní dopředu.
// Formulář nové události (EventForm) se otevírá ve spodním panelu z tlačítka +.
import { useState } from "react";
import * as api from "../api.js";
import { useFamily } from "../family.jsx";
import { useCalendar } from "../lib/useCalendar.js";
import { toDay, dayLabel, fromDay } from "../lib/dates.js";
import { MemberSelect, SectionTitle } from "../components/ui.jsx";
import EventItem from "../components/EventItem.jsx";

export default function CalendarPage() {
  const { findMember } = useFamily();
  const today = toDay();
  const calendar = useCalendar(today, 14);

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
                onDelete={event.id ? () => api.deleteEvent(event.id).then(calendar.reloadOwn) : null}
              />
            ))}
          </section>
        </div>
      ))}
    </>
  );
}

// Formulář nové události (ve spodním panelu)
export function EventForm({ onSaved }) {
  const { members } = useFamily();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(toDay());
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [member, setMember] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    const allDay = startTime === "";

    // Datum + čas -> přesný okamžik v místním čase
    const start = fromDay(date);
    let end = null;
    if (!allDay) {
      const [h, m] = startTime.split(":").map(Number);
      start.setHours(h, m);
      if (endTime) {
        const [eh, em] = endTime.split(":").map(Number);
        end = fromDay(date);
        end.setHours(eh, em);
      }
    }

    await api.addEvent({
      title,
      starts_at: start.toISOString(),
      ends_at: end ? end.toISOString() : null,
      all_day: allDay,
      member_id: member,
    });
    onSaved();
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <input placeholder="Co se děje?" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
      <div className="form-row">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required aria-label="Datum" />
        <MemberSelect members={members} value={member} onChange={setMember} emptyLabel="Celá rodina" />
      </div>
      <div className="form-row">
        <label>
          Od (prázdné = celý den)
          <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        </label>
        <label>
          Do
          <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} disabled={!startTime} />
        </label>
      </div>
      <button className="primary">Přidat do kalendáře</button>
    </form>
  );
}
