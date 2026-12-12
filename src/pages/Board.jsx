// Tabule na tabletu: hodiny, počasí, úkoly, program, nákup, jídlo a vzkazy
import { useEffect, useState } from "react";
import * as api from "../api.js";
import { useFamily } from "../family.jsx";
import { useLive } from "../lib/useLive.js";
import { useCalendar } from "../lib/useCalendar.js";
import { toDay, addDays, weekStart, formatLongDate, dayLabel } from "../lib/dates.js";
import { tasksForDay, weeklyPoints, upcomingTasks, groupByDueDate } from "../lib/tasks.js";
import { loadWeather, describeWeather, PLACE } from "../lib/weather.js";
import { Avatar } from "../components/ui.jsx";
import EventItem from "../components/EventItem.jsx";
import { TaskRow } from "./TodayPage.jsx";

// embedded = přehled v mobilní aplikaci (světlý, bez hodin a nočního ztlumení)
export default function Board({ onExit, embedded = false }) {
  const now = useClock();
  const today = toDay(now);
  const hour = now.getHours();
  const isNight = !embedded && (hour >= 22 || hour < 6);

  return (
    <div className={"board" + (embedded ? " embedded" : "") + (isNight ? " night" : "")}>
      <header className="board-head">
        <div>
          {!embedded && (
            <div className="clock">{now.toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit" })}</div>
          )}
          <div className="board-date">{formatLongDate(now)}</div>
        </div>
        <Weather />
        {onExit && (
          <button className="board-exit" onClick={onExit} aria-label="Zpět do aplikace">⚙️</button>
        )}
      </header>

      <div className="board-grid">
        <TasksColumn today={today} />
        <ProgramColumn today={today} />
        <div className="board-col">
          <MealBox today={today} />
          <ShoppingBox />
          <MessagesBox />
          <RankingBox today={today} />
        </div>
      </div>
    </div>
  );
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

function Weather() {
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    const load = () => loadWeather().then(setWeather).catch(() => {});
    load();
    const timer = setInterval(load, 30 * 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  if (!weather) return <div className="weather" />;
  const current = describeWeather(weather.code);

  return (
    <div className="weather">
      <div className="weather-now">
        <span className="weather-icon">{current.icon}</span>
        <div>
          <div className="weather-temp">{weather.temperature}°</div>
          <div className="weather-text">{current.text}{PLACE && ` · ${PLACE}`}</div>
        </div>
      </div>
      <div className="weather-days">
        {weather.days.map((d, i) => (
          <div key={d.day}>
            <span>{i === 0 ? "Dnes" : i === 1 ? "Zítra" : "Pozítří"}</span>
            <span>{describeWeather(d.code).icon}</span>
            <span>{d.max}° / {d.min}°</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TasksColumn({ today }) {
  const { members, findMember } = useFamily();
  const fromDayValue = weekStart(today);
  const [data, reload] = useLive(
    async () => ({ tasks: await api.getTasks(fromDayValue), done: await api.getTaskDone(fromDayValue) }),
    ["tasks", "task_done"],
    [today]
  );

  if (!data) return <div className="board-col" />;

  const todayTasks = tasksForDay(data.tasks, data.done, today);
  const doneCount = todayTasks.filter((t) => t.done).length;

  // Skupiny: každý člen + "Kdokoliv"
  const groups = [...members.map((m) => ({ member: m, id: m.id })), { member: null, id: null }]
    .map((g) => ({ ...g, tasks: todayTasks.filter((t) => t.assignee_id === g.id) }))
    .filter((g) => g.tasks.length > 0);

  async function toggle(task) {
    await api.toggleTask(task, today, task.assignee_id);
    reload();
  }

  return (
    <div className="board-col">
      <section className="board-box grow-box">
        <h2>
          Dnešní úkoly
          {todayTasks.length > 0 && <span className="counter">{doneCount}/{todayTasks.length}</span>}
        </h2>
        {todayTasks.length > 0 && (
          <div className="progress"><div style={{ width: `${(doneCount / todayTasks.length) * 100}%` }} /></div>
        )}
        {groups.length === 0 && <p className="empty">Dnes žádné úkoly 🎉</p>}
        {groups.map((group) => (
          <div key={group.id || "all"} className="task-group">
            <h3>{group.member ? group.member.name : "Kdokoliv"}</h3>
            {group.tasks.map((task) => (
              <TaskRow key={task.id} task={task} member={findMember(task.assignee_id)} onToggle={toggle} big />
            ))}
          </div>
        ))}
      </section>
    </div>
  );
}

// Jednorázové úkoly s termínem v příštím týdnu (jen pro přehled, neodškrtávají se)
function UpcomingBox({ today }) {
  const { findMember } = useFamily();
  const [tasks] = useLive(() => api.getTasks(weekStart(today)), ["tasks"], [today]);
  if (!tasks) return null;
  const groups = groupByDueDate(upcomingTasks(tasks, today, 7));
  if (groups.length === 0) return null;

  return (
    <section className="board-box">
      <h2>🗓️ Brzy</h2>
      {groups.map((group) => (
        <div key={group.day}>
          <h3>{dayLabel(group.day, today)}</h3>
          {group.tasks.map((task) => (
            <div key={task.id} className="upcoming-task">
              <span className="grow">{task.title}</span>
              {task.points > 0 && <span className="points">+{task.points}</span>}
              <Avatar member={findMember(task.assignee_id)} size={26} />
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}

function ProgramColumn({ today }) {
  const { findMember } = useFamily();
  const calendar = useCalendar(today, 5);
  const now = new Date();

  return (
    <div className="board-col">
      <section className="board-box grow-box">
        <h2>Program</h2>
        {calendar.days.map(({ day, events }) => {
          // U dneška skrýt události, které už skončily
          const visible = day === today
            ? events.filter((e) => e.allDay || new Date(e.end || e.start) > now)
            : events;
          if (day !== today && visible.length === 0) return null;

          return (
            <div key={day} className={"program-day" + (day === today ? " today" : "")}>
              <h3>{dayLabel(day, today)}</h3>
              {visible.length === 0 && <p className="empty">Volno 😌</p>}
              {visible.map((event, i) => (
                <EventItem key={event.id || i} event={event} member={findMember(event.memberId)} />
              ))}
            </div>
          );
        })}
      </section>
      <UpcomingBox today={today} />
    </div>
  );
}

function MealBox({ today }) {
  const tomorrow = addDays(today, 1);
  const [meals] = useLive(() => api.getMeals(today, tomorrow), ["meals"], [today]);
  if (!meals || meals.length === 0) return null;

  const todayMeal = meals.find((m) => m.day === today);
  const tomorrowMeal = meals.find((m) => m.day === tomorrow);

  return (
    <section className="board-box">
      <h2>🍲 Vaříme</h2>
      {todayMeal && <p className="meal-today">{todayMeal.text}</p>}
      {tomorrowMeal && <p className="muted">Zítra: {tomorrowMeal.text}</p>}
    </section>
  );
}

function ShoppingBox() {
  const [data, reload] = useLive(
    async () => ({ lists: await api.getLists(), items: await api.getListItems() }),
    ["lists", "list_items"]
  );
  if (!data || data.lists.length === 0) return null;

  const list = data.lists[0]; // první seznam = Nákup
  const items = data.items.filter((i) => i.list_id === list.id && !i.done);
  const MAX = 10;

  return (
    <section className="board-box">
      <h2>{list.emoji} {list.name} <span className="counter">{items.length}</span></h2>
      {items.length === 0 && <p className="empty">Nic není potřeba</p>}
      <div className="shopping">
        {items.slice(0, MAX).map((item) => (
          <button key={item.id} onClick={() => api.setListItemDone(item.id, true).then(reload)}>
            {item.text}
          </button>
        ))}
      </div>
      {items.length > MAX && <p className="muted">… a dalších {items.length - MAX}</p>}
    </section>
  );
}

function MessagesBox() {
  const { findMember } = useFamily();
  const [messages] = useLive(() => api.getMessages(4), ["messages"]);
  if (!messages) return null;

  // Jen vzkazy z posledního týdne
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recent = messages.filter((m) => new Date(m.created_at).getTime() > weekAgo);
  if (recent.length === 0) return null;

  return (
    <section className="board-box grow-box">
      <h2>📌 Vzkazy</h2>
      {recent.map((msg) => (
        <div key={msg.id} className="board-message">
          <Avatar member={findMember(msg.author_id)} size={28} />
          <p>{msg.text}</p>
        </div>
      ))}
    </section>
  );
}

// Žebříček bodů za splněné úkoly v tomto týdnu
function RankingBox({ today }) {
  const { members } = useFamily();
  const fromDayValue = weekStart(today);
  const [data] = useLive(
    async () => ({ tasks: await api.getTasks(fromDayValue), done: await api.getTaskDone(fromDayValue) }),
    ["tasks", "task_done"],
    [today]
  );
  if (!data) return null;

  const ranking = weeklyPoints(data.tasks, data.done, members, fromDayValue);
  if (!ranking.some((r) => r.points > 0)) return null;

  return (
    <section className="board-box">
      <h2>🏆 Body tento týden</h2>
      <div className="ranking">
        {ranking.map((r, i) => (
          <div key={r.member.id} className="rank">
            <span className="rank-place">{["🥇", "🥈", "🥉"][i] || i + 1}</span>
            <Avatar member={r.member} size={26} />
            <span className="grow">{r.member.name}</span>
            <strong>{r.points}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}
