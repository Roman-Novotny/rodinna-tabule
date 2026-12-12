// Měsíční (nebo týdenní) kalendář s nálepkami a narozeninami.
// Šipkami jde listovat libovolně daleko dopředu i dozadu – data se načtou pro zobrazené dny.
//   wide = tablet: v buňce názvy událostí, vpravo panel vybraného dne, filtr členů
//   jinak mobil: v buňce jen nálepky, pod mřížkou seznam vybraného dne
//   mode = "month" | "week"
import { useState } from "react";
import * as api from "../api.js";
import { useFamily, FAMILY_COLOR } from "../family.jsx";
import { useLive } from "../lib/useLive.js";
import { useCalendar } from "../lib/useCalendar.js";
import { toDay, addDays, fromDay, weekStart, formatTime, WEEKDAYS_SHORT } from "../lib/dates.js";
import { MONTHS, monthGrid, shiftMonth, birthdaysOnDay } from "../lib/month.js";
import { stickerFor, POPULAR } from "../lib/stickers.js";
import { plural } from "../lib/texts.js";
import { Sheet } from "./ui.jsx";
import Icon from "./Icon.jsx";
import Sticker, { StickerBadge } from "./Sticker.jsx";
import EventForm from "./EventForm.jsx";

export default function MonthCalendar({ wide = false, mode = "month", switcher = null }) {
  const { members, findMember } = useFamily();
  const today = toDay();
  const [anchor, setAnchor] = useState(today); // den, podle kterého se ukazuje měsíc / týden
  const [selected, setSelected] = useState(today);
  const [hidden, setHidden] = useState([]); // skrytí členové (filtr na tabletu)
  const [adding, setAdding] = useState(null); // { day, sticker } = otevřený formulář

  const [year, month] = anchor.split("-").map(Number);
  const days = mode === "week" ? Array.from({ length: 7 }, (_, i) => addDays(weekStart(anchor), i)) : monthGrid(year, month - 1);
  const calendar = useCalendar(days[0], days.length);
  const [birthdays] = useLive(api.getBirthdays, ["birthdays"]);
  const [tasks] = useLive(() => api.getTasks(days[0]), ["tasks"], [days[0]]);

  // Šipky: o měsíc / týden. Vybraný den skočí na dnešek, nebo na začátek období.
  function move(count) {
    let next;
    if (mode === "week") next = addDays(anchor, count * 7);
    else {
      const shifted = shiftMonth(year, month - 1, count);
      next = toDay(new Date(shifted.year, shifted.month, 1));
    }
    setAnchor(next);
    setSelected(sameRange(next, today, mode) ? today : next);
  }

  function goToday() {
    setAnchor(today);
    setSelected(today);
  }

  const visible = (e) => !e.memberId || !hidden.includes(e.memberId);
  const dayInfo = (day) => {
    const events = (calendar.days.find((d) => d.day === day)?.events || []).filter(visible);
    const people = birthdaysOnDay(birthdays || [], day);
    const dayTasks = (tasks || []).filter((t) => t.repeat === "none" && !t.done_day && t.due_date === day);
    return { events, people, dayTasks };
  };

  const title = mode === "week" ? weekTitle(days[0], days[6]) : MONTHS[month - 1];
  const showToday = !days.includes(today);

  return (
    <div className={"month" + (wide ? " wide" : "") + (mode === "week" ? " week" : "")}>
      <div className="month-main">
        <header className="month-head">
          <h1>
            {title} <span>{mode === "week" ? days[6].slice(0, 4) : year}</span>
          </h1>
          <div className="month-nav">
            <button onClick={() => move(-1)} aria-label="Předchozí"><Icon name="sipka" size={20} style={{ transform: "scaleX(-1)" }} /></button>
            <button onClick={() => move(1)} aria-label="Další"><Icon name="sipka" size={20} /></button>
            {showToday && <button className="month-today" onClick={goToday}>Dnes</button>}
          </div>
          {wide && (
            <div className="member-filter">
              {members.map((m) => {
                const off = hidden.includes(m.id);
                return (
                  <button
                    key={m.id}
                    className={off ? "off" : ""}
                    aria-pressed={!off}
                    onClick={() => setHidden(off ? hidden.filter((id) => id !== m.id) : [...hidden, m.id])}
                  >
                    <i className="dot" style={{ background: m.color }} /> {m.name}
                  </button>
                );
              })}
            </div>
          )}
          {switcher}
        </header>

        <div className="month-weekdays">
          {WEEKDAYS_SHORT.map((d) => <span key={d}>{d}</span>)}
        </div>

        <div className="month-grid" style={{ gridTemplateRows: `repeat(${days.length / 7}, 1fr)` }}>
          {days.map((day, index) => {
            const { events, people } = dayInfo(day);
            const outside = mode === "month" && Number(day.slice(5, 7)) !== month;
            return (
              <button
                key={day}
                className={
                  "month-cell" +
                  (outside ? " outside" : "") +
                  (day === selected ? " selected" : "") +
                  (people.length > 0 ? " birthday" : "")
                }
                onClick={() => setSelected(day)}
                aria-label={cellLabel(day, events.length + people.length)}
              >
                <span className={"month-num" + (day === today ? " today" : "")}>{Number(day.slice(8))}</span>
                {people.length > 0 && <Sticker id="narozeniny" size={wide ? 54 : 30} className="cake" />}
                {wide ? (
                  <WideCell day={day} index={index} events={events} people={people} week={mode === "week"} findMember={findMember} />
                ) : (
                  <SmallCell events={events} birthdays={people.length} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <DayPanel
        day={selected}
        today={today}
        wide={wide}
        info={dayInfo(selected)}
        findMember={findMember}
        onAdd={(sticker) => setAdding({ day: selected, sticker })}
      />

      {adding && (
        <Sheet title="Nová událost" onClose={() => setAdding(null)}>
          <EventForm
            initialDate={adding.day}
            initialSticker={adding.sticker}
            onSaved={() => {
              setAdding(null);
              calendar.reloadOwn();
            }}
          />
        </Sheet>
      )}
    </div>
  );
}

// Je den ve stejném měsíci / týdnu?
function sameRange(a, b, mode) {
  return mode === "week" ? weekStart(a) === weekStart(b) : a.slice(0, 7) === b.slice(0, 7);
}

// "7.–13. prosince", přes konec měsíce "28. 12. – 3. 1."
function weekTitle(first, last) {
  const a = fromDay(first);
  const b = fromDay(last);
  if (a.getMonth() === b.getMonth()) return `${a.getDate()}.–${b.toLocaleDateString("cs-CZ", { day: "numeric", month: "long" })}`;
  return `${a.getDate()}. ${a.getMonth() + 1}. – ${b.getDate()}. ${b.getMonth() + 1}.`;
}

function cellLabel(day, count) {
  const date = fromDay(day).toLocaleDateString("cs-CZ", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return count > 0 ? `${date}, ${count} ${plural(count, "událost", "události", "událostí")}` : date;
}

// První a poslední den události ("RRRR-MM-DD")
function eventSpan(event) {
  if (event.allDay) return [event.start, event.end ? addDays(event.end, -1) : event.start];
  const start = toDay(new Date(event.start));
  const end = event.end ? toDay(new Date(new Date(event.end).getTime() - 1)) : start;
  return [start, end < start ? start : end];
}

// Buňka na tabletu: nálepka + název + tečka, vícedenní události jako pruh přes dny
function WideCell({ day, index, events, people, week, findMember }) {
  const limit = week ? 99 : 2;
  const items = [
    ...people.map((p) => ({ key: "b" + p.id, sticker: "narozeniny", title: `${p.name} ${p.age}!`, color: findMember(p.member_id)?.color || FAMILY_COLOR })),
    ...events.map((e, i) => ({
      key: e.id || e.title + i,
      event: e,
      sticker: stickerFor(e),
      title: week && !e.allDay ? `${formatTime(e.start)} ${e.title}` : e.title, // v týdnu i s časem
      color: findMember(e.memberId)?.color || FAMILY_COLOR,
    })),
  ];
  const shown = items.slice(0, limit);
  const more = items.length - shown.length;

  return (
    <span className="cell-items">
      {shown.map((item) => {
        let className = "chip-event";
        let label = item.title;
        if (item.event) {
          const [first, last] = eventSpan(item.event);
          if (first !== last) {
            const startsHere = day === first || index % 7 === 0;
            const endsHere = day === last || index % 7 === 6;
            className += " multi" + (startsHere ? "" : " cont-left") + (endsHere ? "" : " cont-right");
            if (!startsHere) label = "";
          }
        }
        return (
          <span key={item.key} className={className}>
            {label && <Sticker id={item.sticker} size={20} />}
            <span className="chip-title">{label}</span>
            {label && <i className="dot" style={{ background: item.color }} />}
          </span>
        );
      })}
      {more > 0 && <span className="chip-more">+{more}</span>}
    </span>
  );
}

// Buňka na mobilu: jen nálepky (nejvýš 2), bez nálepky tečka v barvě člena
function SmallCell({ events, birthdays }) {
  const { findMember } = useFamily();
  return (
    <span className="cell-stickers">
      {birthdays > 0 && <Sticker id="narozeniny" size={18} />}
      {events.slice(0, birthdays > 0 ? 1 : 2).map((e, i) => {
        const id = stickerFor(e);
        return id ? (
          <Sticker key={e.id || e.title + i} id={id} size={18} />
        ) : (
          <i key={e.id || e.title + i} className="dot" style={{ background: findMember(e.memberId)?.color || FAMILY_COLOR }} />
        );
      })}
    </span>
  );
}

// Panel / seznam vybraného dne
function DayPanel({ day, today, wide, info, findMember, onAdd }) {
  const { events, people, dayTasks } = info;
  const date = fromDay(day);
  const weekday = date.toLocaleDateString("cs-CZ", { weekday: "long" });
  const count = events.length + people.length;

  return (
    <aside className="day-panel" aria-label="Vybraný den">
      {wide ? (
        <>
          <small className="day-weekday">{day === today ? "Dnes · " + weekday : weekday}</small>
          <h2 className="day-title">{date.toLocaleDateString("cs-CZ", { day: "numeric", month: "long" })}</h2>
        </>
      ) : (
        <div className="day-head">
          <h2 className="day-title">
            {capitalize(weekday)} {date.getDate()}. {date.getMonth() + 1}.
          </h2>
          <span>{count} {plural(count, "událost", "události", "událostí")}</span>
          <button className="link" onClick={() => onAdd(null)}><Icon name="pridat" size={14} /> Přidat</button>
        </div>
      )}

      <div className="day-cards">
        {people.map((p) => (
          <div key={p.id} className="day-card birthday-card">
            <Sticker id="narozeniny" size={wide ? 70 : 52} />
            <div className="grow">
              <b>{p.name} má narozeniny</b>
              <small>{wide ? `${p.age} let · nezapomeňte na dárek!` : `celý den · ${p.age} let`}</small>
            </div>
            {p.member_id && <i className="dot" style={{ background: findMember(p.member_id)?.color }} />}
          </div>
        ))}

        {events.map((e, i) => {
          const member = findMember(e.memberId);
          const sticker = stickerFor(e);
          return (
            <div key={e.id || e.title + i} className="day-card">
              {sticker ? <StickerBadge id={sticker} size={wide ? 56 : 52} /> : <span className="sticker-badge empty"><Icon name="kalendar" size={24} /></span>}
              <div className="grow">
                <b>{e.title}</b>
                <small>{e.allDay ? "celý den" : formatTime(e.start)} · {member ? member.name : "celá rodina"}</small>
              </div>
              <i className="dot" style={{ background: member?.color || FAMILY_COLOR }} />
            </div>
          );
        })}

        {dayTasks.map((t) => {
          const member = findMember(t.assignee_id);
          const sticker = stickerFor(t);
          return (
            <div key={t.id} className="day-card">
              {sticker ? <StickerBadge id={sticker} size={wide ? 56 : 52} /> : <span className="sticker-badge empty"><Icon name="dnes" size={24} /></span>}
              <div className="grow">
                <b>{t.title}</b>
                <small>úkol · {member ? member.name : "kdokoliv"}</small>
              </div>
            </div>
          );
        })}

        {count === 0 && dayTasks.length === 0 && <p className="empty-card">Nic naplánováno</p>}
      </div>

      {wide && (
        <div className="day-add">
          <button className="link" onClick={() => onAdd(null)}>+ Přidat událost</button>
          <div className="day-add-stickers">
            {POPULAR.slice(0, 6).map((id) => (
              <button key={id} onClick={() => onAdd(id)} aria-label={"Přidat událost s nálepkou " + id}>
                <Sticker id={id} size={30} />
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
