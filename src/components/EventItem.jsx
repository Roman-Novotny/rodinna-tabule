// Jedna událost v kalendáři
import { formatTime } from "../lib/dates.js";
import { Avatar } from "./ui.jsx";

export default function EventItem({ event, member, onDelete }) {
  return (
    <div className="event" style={{ borderColor: member ? member.color : "var(--muted)" }}>
      <span className="event-time">{event.allDay ? "celý den" : formatTime(event.start)}</span>
      <span className="grow">{event.title}</span>
      <Avatar member={member} size={22} />
      {onDelete && <button className="delete" onClick={onDelete}>✕</button>}
    </div>
  );
}
