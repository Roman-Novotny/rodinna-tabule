// Formulář nové události (ve spodním panelu).
// Nálepka: "Automaticky" (podle názvu) nebo ruční výběr – uloží se do events.sticker.
import { useState } from "react";
import * as api from "../api.js";
import { useFamily } from "../family.jsx";
import { toDay, fromDay } from "../lib/dates.js";
import { pickSticker, POPULAR, STICKERS } from "../lib/stickers.js";
import { MemberSelect } from "./ui.jsx";
import Sticker from "./Sticker.jsx";

export default function EventForm({ onSaved, initialDate, initialSticker = null }) {
  const { members } = useFamily();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(initialDate || toDay());
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [member, setMember] = useState(null);
  const [sticker, setSticker] = useState(initialSticker); // null = automaticky
  const [showAll, setShowAll] = useState(false);

  const autoSticker = pickSticker(title);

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
      sticker,
    });
    onSaved();
  }

  // Nabídka: oblíbené (+ vybraná, když mezi nimi není), nebo všechny
  const choices = showAll ? STICKERS.map((s) => s.id) : [...new Set([...(sticker ? [sticker] : []), ...POPULAR])];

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

      <div className="sticker-picker" role="radiogroup" aria-label="Nálepka">
        <button
          type="button"
          role="radio"
          aria-checked={sticker === null}
          className={"sticker-auto" + (sticker === null ? " active" : "")}
          onClick={() => setSticker(null)}
        >
          {autoSticker ? <Sticker id={autoSticker} size={26} /> : null} Automaticky
        </button>
        <div className={"sticker-choices" + (showAll ? " all" : "")}>
          {choices.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={sticker === id}
              aria-label={STICKERS.find((s) => s.id === id)?.nazev}
              className={sticker === id ? "active" : ""}
              onClick={() => setSticker(id)}
            >
              <Sticker id={id} size={30} />
            </button>
          ))}
          <button type="button" className="sticker-more" onClick={() => setShowAll(!showAll)}>
            {showAll ? "Méně" : "Další…"}
          </button>
        </div>
      </div>

      <button className="primary">Přidat do kalendáře</button>
    </form>
  );
}
