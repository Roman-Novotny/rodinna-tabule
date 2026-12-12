// Mobil: kalendář na 14 dní dopředu + přidání vlastní události
import { useState } from "react";
import * as api from "../api.js";
import { useFamily } from "../family.jsx";
import { useCalendar } from "../lib/useCalendar.js";
import { toDay, dayLabel, fromDay } from "../lib/dates.js";
import { Card, Empty, MemberSelect } from "../components/ui.jsx";
import EventItem from "../components/EventItem.jsx";

export default function CalendarPage() {
  const { findMember } = useFamily();
  const today = toDay();
  const calendar = useCalendar(today, 14);

  if (!calendar.loaded) return <p className="loading">Načítám…</p>;

  return (
    <>
      <Card title="Nová událost">
        <EventForm onSaved={calendar.reloadOwn} />
      </Card>

      {calendar.googleError && <p className="note error">Google Kalendář: {calendar.googleError}</p>}

      {calendar.days.map(({ day, events }) => (
        <Card key={day} title={dayLabel(day, today)}>
          {events.length === 0 && <Empty>Nic naplánováno</Empty>}
          {events.map((event, i) => (
            <EventItem
              key={event.id || i}
              event={event}
              member={findMember(event.memberId)}
              onDelete={event.id ? () => api.deleteEvent(event.id).then(calendar.reloadOwn) : null}
            />
          ))}
        </Card>
      ))}
    </>
  );
}

function EventForm({ onSaved }) {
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
    setTitle("");
    setStartTime("");
    setEndTime("");
    onSaved();
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <input placeholder="Co se děje?" value={title} onChange={(e) => setTitle(e.target.value)} required />
      <div className="form-row">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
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
