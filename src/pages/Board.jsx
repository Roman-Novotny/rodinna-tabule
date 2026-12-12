// Tabule na tabletu: hodiny, časová osa dne, počasí, sloupec pro každého člena,
// vaření, společné úkoly, nákup, vzkaz a spodní pruh s dalšími dny.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as api from "../api.js";
import { useFamily, FAMILY_COLOR } from "../family.jsx";
import { useLive } from "../lib/useLive.js";
import { useCalendar } from "../lib/useCalendar.js";
import { toDay, addDays, weekStart, fromDay, formatTime } from "../lib/dates.js";
import { tasksForDay, weeklyPoints, upcomingTasks } from "../lib/tasks.js";
import { greeting, lateLabel, countdown } from "../lib/texts.js";
import { loadWeather, describeWeather, PLACE } from "../lib/weather.js";
import { Avatar, Ring, TaskCard } from "../components/ui.jsx";
import Icon from "../components/Icon.jsx";
import MonthCalendar from "../components/MonthCalendar.jsx";

// Obrazovky tabule: Den (hlavní), Týden, Měsíc. Měsíc se může sám střídat s hlavní.
const ROTATE_KEY = "boardRotate";
const ROTATE_MS = 60 * 1000;
const IDLE_BACK_MS = 3 * 60 * 1000; // bez dotyku se kalendář sám vrátí na hlavní obrazovku

export default function Board({ onExit }) {
  const now = useClock();
  const hour = now.getHours();
  const isNight = hour >= 22 || hour < 6;
  const [screen, setScreen] = useState("den"); // "den" | "tyden" | "mesic"
  const [rotate, setRotate] = useState(() => readSetting(ROTATE_KEY));

  // Střídání hlavní obrazovky a měsíce (nastavení si pamatuje tablet)
  useEffect(() => {
    if (!rotate) return;
    const timer = setInterval(() => setScreen((s) => (s === "den" ? "mesic" : "den")), ROTATE_MS);
    return () => clearInterval(timer);
  }, [rotate]);

  // Kalendář otevřený prstem: po 3 minutách bez dotyku zpět na hlavní obrazovku
  useEffect(() => {
    if (screen === "den" || rotate) return;
    let timer = setTimeout(() => setScreen("den"), IDLE_BACK_MS);
    const restart = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setScreen("den"), IDLE_BACK_MS);
    };
    window.addEventListener("pointerdown", restart);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", restart);
    };
  }, [screen, rotate]);

  function toggleRotate() {
    writeSetting(ROTATE_KEY, !rotate);
    setRotate(!rotate);
  }

  if (screen === "den") {
    return <DayBoard now={now} isNight={isNight} onExit={onExit} onCalendar={() => setScreen("mesic")} />;
  }

  return (
    <div className={"board board-calendar" + (isNight ? " night" : "")}>
      <MonthCalendar
        key={screen}
        wide
        mode={screen === "tyden" ? "week" : "month"}
        switcher={
          <div className="board-switch">
            <button className="board-back" onClick={() => setScreen("den")}>
              <Icon name="sipka" size={18} style={{ transform: "scaleX(-1)" }} /> Tabule
            </button>
            <div className="segmented" role="tablist" aria-label="Obrazovka tabule">
              {[["den", "Den"], ["tyden", "Týden"], ["mesic", "Měsíc"]].map(([id, label]) => (
                <button key={id} role="tab" aria-selected={screen === id} className={screen === id ? "active" : ""} onClick={() => setScreen(id)}>
                  {label}
                </button>
              ))}
            </div>
            <button className={"rotate" + (rotate ? " on" : "")} aria-pressed={rotate} onClick={toggleRotate} title="Střídat měsíc s hlavní obrazovkou">
              Střídat
            </button>
          </div>
        }
      />
    </div>
  );
}

// Nastavení jen pro toto zařízení (localStorage může být zakázaný)
function readSetting(key) {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeSetting(key, on) {
  try {
    localStorage.setItem(key, on ? "1" : "0");
  } catch {
    // nevadí, jen se nastavení nezapamatuje
  }
}

// Hlavní obrazovka tabule (dnešek)
function DayBoard({ now, isNight, onExit, onCalendar }) {
  const today = toDay(now);

  const { members } = useFamily();
  const fromDayValue = weekStart(today);
  const [taskData, reloadTasks] = useLive(
    async () => ({ tasks: await api.getTasks(fromDayValue), done: await api.getTaskDone(fromDayValue) }),
    ["tasks", "task_done"],
    [today]
  );
  const calendar = useCalendar(today, 8);

  // Úkoly na dnes (s "done") a body za týden
  const todayTasks = taskData ? tasksForDay(taskData.tasks, taskData.done, today) : [];
  const ranking = taskData ? weeklyPoints(taskData.tasks, taskData.done, members, fromDayValue) : [];
  const soon = taskData ? upcomingTasks(taskData.tasks, today, 7) : []; // úkoly s termínem v příštím týdnu

  // Odškrtnutí prstem: body dostane ten, komu úkol patří
  async function toggle(task) {
    await api.toggleTask(task, today, task.assignee_id);
    reloadTasks();
  }

  return (
    <div className={"board" + (isNight ? " night" : "")}>
      <header className="board-head">
        <When now={now} />
        <Timeline now={now} events={calendar.days[0]?.events || []} />
        <Weather />
        <div className="board-corner">
          {onExit && (
            <button onClick={onExit} aria-label="Zpět do aplikace">
              <Icon name="nastaveni" size={22} />
            </button>
          )}
          <button onClick={onCalendar} aria-label="Kalendář">
            <Icon name="kalendar" size={22} />
          </button>
        </div>
      </header>

      <div className="board-body">
        <div className="lanes" style={{ gridTemplateColumns: lanesColumns(members.length) }}>
          {members.map((member) => (
            <Lane
              key={member.id}
              member={member}
              today={today}
              now={now}
              tasks={todayTasks.filter((t) => t.assignee_id === member.id)}
              soon={soon.filter((t) => t.assignee_id === member.id)}
              points={ranking.find((r) => r.member.id === member.id)?.points || 0}
              isLeader={isLeader(ranking, member.id)}
              calendarDays={calendar.days}
              onToggle={toggle}
            />
          ))}
        </div>

        <aside className="side">
          <MealBox today={today} />
          <SharedTasks
            tasks={todayTasks.filter((t) => t.assignee_id === null)}
            soon={soon.filter((t) => t.assignee_id === null)}
            today={today}
            onToggle={toggle}
          />
          <ListsBoxes />
          <NoteBox today={today} />
        </aside>
      </div>

      <DaysStrip days={calendar.days.slice(1, 5)} today={today} />
    </div>
  );
}

// Šířka sloupců členů: do 6 členů se vejdou, od 7 se posouvá do strany
function lanesColumns(count) {
  return count >= 7 ? `repeat(${count}, 190px)` : `repeat(${Math.max(count, 1)}, minmax(0, 1fr))`;
}

// Vede ten, kdo má nejvíc bodů (a aspoň nějaké)
function isLeader(ranking, memberId) {
  const best = Math.max(0, ...ranking.map((r) => r.points));
  return best > 0 && ranking.some((r) => r.member.id === memberId && r.points === best);
}

// Aktuální čas, obnovuje se každých 10 sekund
function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10 * 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

// ---------------------------------------------------------------------
// Hlavička
// ---------------------------------------------------------------------
function When({ now }) {
  const { family } = useFamily();
  const weekday = now.toLocaleDateString("cs-CZ", { weekday: "long" });
  const date = now.toLocaleDateString("cs-CZ", { day: "numeric", month: "long" });

  return (
    <div className="when">
      <div className="when-day">{weekday} · {date}</div>
      <div className="clock">{now.toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit" })}</div>
      <div className="when-hi">{greeting(now.getHours())}, <b>{family.name}</b></div>
    </div>
  );
}

// Časová osa dne 7–22 h: uplynulá část, značka "teď" a dnešní události
const DAY_START = 7;
const DAY_END = 22;
const HOUR_LABELS = [7, 9, 11, 13, 15, 17, 19, 21];

function position(date) {
  const hours = date.getHours() + date.getMinutes() / 60;
  const part = (hours - DAY_START) / (DAY_END - DAY_START);
  return Math.min(100, Math.max(0, part * 100));
}

// "Hokej – zápas" -> "Hokej" (krátký název na osu a do odpočtu)
function shortTitle(title) {
  return title.split(/\s[–-]\s/)[0];
}

function Timeline({ now, events }) {
  const { findMember } = useFamily();
  const timed = events.filter((e) => !e.allDay);
  const allDay = events.filter((e) => e.allDay);
  const next = timed.find((e) => new Date(e.start) > now);
  const trackRef = useRef(null);

  // Pilulky se nesmí překrývat: každou posuneme až za předchozí
  // a omezíme šířku, aby nepřetekla z osy.
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const width = track.clientWidth;
    let minLeft = 0;
    for (const pill of track.querySelectorAll(".track-event")) {
      pill.style.display = "";
      pill.style.maxWidth = "";
      const left = Math.max((Number(pill.dataset.pos) / 100) * width, minLeft);
      // Na úzké ose se už nevejde -> schovat (odpočet nahoře zůstává)
      if (left > width - 50) {
        pill.style.display = "none";
        continue;
      }
      pill.style.left = left + "px";
      pill.style.maxWidth = width - left + "px";
      minLeft = left + Math.min(pill.offsetWidth, width - left) + 6;
    }
  });

  return (
    <section className="timeline">
      <h3 className="box-title">
        <span>Dnešní program</span>
        {next && (
          <span className="countdown">
            {countdown(now, new Date(next.start))} {shortTitle(next.title).toLowerCase()}
          </span>
        )}
      </h3>

      {allDay.length > 0 && (
        <div className="allday">
          {allDay.map((event, i) => (
            <span key={event.id || i} className="allday-tag" style={{ "--c": eventColor(event, findMember) }}>
              {event.title}
            </span>
          ))}
        </div>
      )}

      <div className="track" ref={trackRef}>
        <div className="track-bar" />
        <div className="track-past" style={{ width: position(now) + "%" }} />
        {timed.map((event, i) => {
          const start = new Date(event.start);
          const isPast = new Date(event.end || event.start) < now;
          return (
            <div
              key={event.id || i}
              className={"track-event" + (isPast ? " past" : "")}
              data-pos={position(start)}
              style={{ background: eventColor(event, findMember) }}
            >
              <Icon name="cas" size={15} /> {formatTime(event.start)} {shortTitle(event.title)}
            </div>
          );
        })}
        <div className="track-now" style={{ left: position(now) + "%" }}><span>teď</span></div>
        <div className="track-hours">
          {HOUR_LABELS.map((h) => (
            <span key={h} style={{ left: ((h - DAY_START) / (DAY_END - DAY_START)) * 100 + "%" }}>{h}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

function eventColor(event, findMember) {
  return findMember(event.memberId)?.color || FAMILY_COLOR;
}

function Weather() {
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    const load = () => loadWeather().then(setWeather).catch(() => {});
    load();
    const timer = setInterval(load, 30 * 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  if (!weather) return <section className="weather sky-zatazeno" />;
  const current = describeWeather(weather.code);

  return (
    <section className={"weather sky-" + current.sky}>
      <Icon name={current.icon} size={70} className="weather-icon" />
      <div className="weather-temp">{weather.temperature}°</div>
      <div className="weather-text">{current.text}{PLACE && ` · ${PLACE}`}</div>
      <div className="weather-days">
        {weather.days.slice(1, 4).map((d, i) => (
          <span key={d.day}>
            {i === 0 ? "Zítra" : shortWeekday(d.day)}
            <b><Icon name={describeWeather(d.code).icon} size={16} /> {d.max}°</b>
          </span>
        ))}
      </div>
    </section>
  );
}

// "2026-12-14" -> "Po"
function shortWeekday(day) {
  const name = fromDay(day).toLocaleDateString("cs-CZ", { weekday: "short" });
  return name.charAt(0).toUpperCase() + name.slice(1);
}

// ---------------------------------------------------------------------
// Sloupec člena
// ---------------------------------------------------------------------
function Lane({ member, today, now, tasks, soon, points, isLeader, calendarDays, onToggle }) {
  const doneCount = tasks.filter((t) => t.done).length;
  const allDone = tasks.length > 0 && doneCount === tasks.length;
  const nextEvent = findNextEvent(calendarDays, member.id, now);

  return (
    <section className="lane" style={{ "--c": member.color }} aria-label={member.name}>
      <div className="lane-head">
        <Avatar member={member} size={42} />
        <h2>{member.name}</h2>
        <Ring done={doneCount} total={tasks.length} color={member.color} track="var(--card)" />
      </div>

      {tasks.map((task) => {
        const late = lateLabel(task, today);
        return <TaskCard key={task.id} task={task} color={member.color} note={late} late={!!late} onToggle={onToggle} />;
      })}

      {allDone && (
        <p className="lane-done"><Icon name="hotovo" size={22} /> Hotovo na dnes</p>
      )}
      {tasks.length === 0 && <p className="lane-empty">Dnes žádné úkoly</p>}

      {nextEvent && (
        <div className="lane-event">
          <b>{eventWhen(nextEvent.event, nextEvent.day, today)}</b> {nextEvent.event.title}
        </div>
      )}

      <SoonTasks tasks={soon} today={today} />

      <div className="lane-foot">
        <span>Tento týden {isLeader && <Icon name="medaile" size={18} className="leader" />}</span>
        <strong><Icon name="hvezda" size={17} className="star" /> {points}</strong>
      </div>
    </section>
  );
}

// Úkoly s termínem v příštích dnech (jen pro přehled, odškrtávají se v mobilu)
function SoonTasks({ tasks, today }) {
  if (tasks.length === 0) return null;
  return (
    <div className="soon">
      {tasks.map((task) => (
        <div key={task.id} className="soon-task">
          <Icon name="dnes" size={14} />
          <b>{task.due_date === addDays(today, 1) ? "Zítra" : shortWeekday(task.due_date)}</b>
          <span className="grow">{task.title}</span>
        </div>
      ))}
    </div>
  );
}

// Nejbližší událost člena: dnes (ještě neskončila) nebo v dalších dnech
function findNextEvent(days, memberId, now) {
  for (const { day, events } of days) {
    const event = events.find(
      (e) => e.memberId === memberId && (e.allDay || new Date(e.end || e.start) > now)
    );
    if (event) return { day, event };
  }
  return null;
}

// "15:00", "Zítra 14:00", "Po 8:30", "St celý den"
function eventWhen(event, day, today) {
  const time = event.allDay ? "celý den" : formatTime(event.start).replace(/^0/, "");
  if (day === today) return time;
  if (day === addDays(today, 1)) return "Zítra " + time;
  return shortWeekday(day) + " " + time;
}

// ---------------------------------------------------------------------
// Pravý panel
// ---------------------------------------------------------------------
function MealBox({ today }) {
  const tomorrow = addDays(today, 1);
  const [meals] = useLive(() => api.getMeals(today, tomorrow), ["meals"], [today]);
  if (!meals || meals.length === 0) return null;

  const todayMeal = meals.find((m) => m.day === today);
  const tomorrowMeal = meals.find((m) => m.day === tomorrow);

  return (
    <section className="box">
      <h3 className="box-title"><span>Dnes vaříme</span></h3>
      <div className="meal">
        <Icon name="vareni" size={46} className="meal-icon" />
        <div>
          <div className="meal-today">{todayMeal ? todayMeal.text : "Zatím nevíme"}</div>
          {tomorrowMeal && <small>Zítra: {tomorrowMeal.text}</small>}
        </div>
      </div>
    </section>
  );
}

// Úkoly pro kohokoliv
function SharedTasks({ tasks, soon, today, onToggle }) {
  if (tasks.length === 0 && soon.length === 0) return null;
  return (
    <section className="box">
      <h3 className="box-title"><span><Icon name="rodina" size={16} /> Společné</span></h3>
      <div className="shared">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} color={FAMILY_COLOR} onToggle={onToggle} />
        ))}
      </div>
      <SoonTasks tasks={soon} today={today} />
    </section>
  );
}

// Seznamy: Nákup vždy, ostatní seznamy jen když v nich něco je. Ťuknutím položku odškrtnout.
function ListsBoxes() {
  const [data, reload] = useLive(
    async () => ({ lists: await api.getLists(), items: await api.getListItems() }),
    ["lists", "list_items"]
  );
  if (!data || data.lists.length === 0) return null;

  return data.lists.map((list, index) => {
    const items = data.items.filter((i) => i.list_id === list.id && !i.done);
    if (index > 0 && items.length === 0) return null;
    return <ListBox key={list.id} list={list} items={items} isShopping={index === 0} onDone={reload} />;
  });
}

function ListBox({ list, items, isShopping, onDone }) {
  const MAX = isShopping ? 10 : 6;
  return (
    <section className="box" aria-label={list.name}>
      <h3 className="box-title">
        <span>{isShopping && <Icon name="nakup" size={16} />} {list.name}</span>
        <span className="counter">{items.length}</span>
      </h3>
      {items.length === 0 && <p className="empty">Nic není potřeba</p>}
      <div className="chips-static">
        {items.slice(0, MAX).map((item) => (
          <button key={item.id} className="chip" onClick={() => api.setListItemDone(item.id, true).then(onDone)}>
            {item.text}
          </button>
        ))}
      </div>
      {items.length > MAX && <p className="muted">… a dalších {items.length - MAX}</p>}
    </section>
  );
}

// Nejnovější vzkazy z posledního týdne (nejvýš 3) jako žluté papírky
function NoteBox({ today }) {
  const [messages] = useLive(() => api.getMessages(3), ["messages"]);
  if (!messages) return null;

  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recent = messages.filter((m) => new Date(m.created_at).getTime() > weekAgo);
  return recent.map((message) => <Note key={message.id} message={message} today={today} />);
}

function Note({ message, today }) {
  const { findMember } = useFamily();
  const created = new Date(message.created_at);
  const author = findMember(message.author_id);
  const day = toDay(created);
  const when = day === today ? "dnes" : day === addDays(today, -1) ? "včera" : created.toLocaleDateString("cs-CZ", { weekday: "long" });

  return (
    <section className="note-paper" aria-label="Vzkaz">
      <span className="pin" />
      <p>{message.text}</p>
      <div className="note-from">
        <Avatar member={author} size={18} />
        {author?.name} · {when} {formatTime(created).replace(/^0/, "")}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------
// Spodní pruh: události na další 4 dny
// ---------------------------------------------------------------------
function DaysStrip({ days, today }) {
  const { findMember } = useFamily();

  return (
    <footer className="strip">
      {days.map(({ day, events }) => {
        const label = day === addDays(today, 1) ? "Zítra" : capitalize(fromDay(day).toLocaleDateString("cs-CZ", { weekday: "long" }));
        return (
          <div key={day} className="strip-day">
            <b>{label}</b>
            {events.length === 0 && <span className="strip-item">volno</span>}
            {events.map((event, i) => (
              <span key={event.id || i} className="strip-item">
                {event.title}{!event.allDay && " " + formatTime(event.start).replace(/^0/, "")}
                <i className="dot" style={{ background: eventColor(event, findMember) }} />
              </span>
            ))}
          </div>
        );
      })}
    </footer>
  );
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
