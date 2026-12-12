// Mobil: dnešní úkoly + přidávání a správa úkolů
import { useState } from "react";
import * as api from "../api.js";
import { useFamily } from "../family.jsx";
import { useLive } from "../lib/useLive.js";
import { toDay, weekStart, formatLongDate, fromDay, dayLabel, WEEKDAYS_SHORT } from "../lib/dates.js";
import { tasksForDay, upcomingTasks, groupByDueDate } from "../lib/tasks.js";
import { Avatar, Card, Empty, MemberSelect } from "../components/ui.jsx";

export default function TodayPage() {
  const { me, findMember } = useFamily();
  const today = toDay();
  const fromDayValue = weekStart(today);

  const [data, reload] = useLive(
    async () => ({ tasks: await api.getTasks(fromDayValue), done: await api.getTaskDone(fromDayValue) }),
    ["tasks", "task_done"],
    [today]
  );
  const [showAll, setShowAll] = useState(false);

  if (!data) return <p className="loading">Načítám…</p>;

  const todayTasks = tasksForDay(data.tasks, data.done, today);
  const mine = todayTasks.filter((t) => t.assignee_id === me.id || t.assignee_id === null);
  const others = todayTasks.filter((t) => t.assignee_id !== me.id && t.assignee_id !== null);
  const upcoming = groupByDueDate(upcomingTasks(data.tasks, today));

  // Body dostane ten, komu úkol patří (u "kdokoliv" ten, kdo ho odškrtl)
  async function toggle(task) {
    await api.toggleTask(task, today, task.assignee_id || me.id);
    reload();
  }

  return (
    <>
      <p className="date-line">{formatLongDate(new Date())}</p>

      <Card title="Moje úkoly">
        {mine.length === 0 && <Empty>Dnes nic. Užij si den! 🎉</Empty>}
        {mine.map((task) => (
          <TaskRow key={task.id} task={task} member={findMember(task.assignee_id)} onToggle={toggle} />
        ))}
      </Card>

      {others.length > 0 && (
        <Card title="Ostatní">
          {others.map((task) => (
            <TaskRow key={task.id} task={task} member={findMember(task.assignee_id)} onToggle={toggle} />
          ))}
        </Card>
      )}

      {upcoming.length > 0 && (
        <Card title="Nadcházející">
          {upcoming.map((group) => (
            <div key={group.day}>
              <div className="card-head small"><h3>{dayLabel(group.day, today)}</h3></div>
              {/* Odškrtnutí = hotovo dřív (body se připíšou dnes) */}
              {group.tasks.map((task) => (
                <TaskRow key={task.id} task={task} member={findMember(task.assignee_id)} onToggle={toggle} />
              ))}
            </div>
          ))}
        </Card>
      )}

      <Card title="Nový úkol">
        <TaskForm onSaved={reload} />
      </Card>

      <Card
        title="Všechny úkoly"
        action={<button className="link" onClick={() => setShowAll(!showAll)}>{showAll ? "Skrýt" : "Zobrazit"}</button>}
      >
        {showAll &&
          data.tasks.map((task) => (
            <div key={task.id} className="row">
              <Avatar member={findMember(task.assignee_id)} size={24} />
              <div className="grow">
                {task.title}
                <small>{describeRepeat(task)}{task.points > 0 && ` · ${task.points} b.`}</small>
              </div>
              <button className="delete" onClick={() => api.deleteTask(task.id).then(reload)}>✕</button>
            </div>
          ))}
      </Card>
    </>
  );
}

export function TaskRow({ task, member, onToggle, big = false }) {
  return (
    <button className={"task" + (task.done ? " done" : "") + (big ? " big" : "")} onClick={() => onToggle(task)}>
      <span className="checkbox">{task.done ? "✓" : ""}</span>
      <span className="grow">{task.title}</span>
      {task.points > 0 && <span className="points">+{task.points}</span>}
      <Avatar member={member} size={big ? 34 : 26} />
    </button>
  );
}

function describeRepeat(task) {
  if (task.repeat === "daily") return "Každý den";
  if (task.repeat === "weekly") return task.week_days.map((d) => WEEKDAYS_SHORT[d - 1]).join(", ");
  if (task.due_date) return "Do " + fromDay(task.due_date).toLocaleDateString("cs-CZ");
  return "Jednorázově";
}

function TaskForm({ onSaved }) {
  const { members } = useFamily();
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState(null);
  const [repeat, setRepeat] = useState("none");
  const [weekDays, setWeekDays] = useState([]);
  const [dueDate, setDueDate] = useState(toDay());
  const [points, setPoints] = useState(0);

  function toggleDay(day) {
    setWeekDays(weekDays.includes(day) ? weekDays.filter((d) => d !== day) : [...weekDays, day].sort());
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (repeat === "weekly" && weekDays.length === 0) return alert("Vyber aspoň jeden den.");

    await api.addTask({
      title,
      assignee_id: assignee,
      repeat,
      week_days: repeat === "weekly" ? weekDays : [],
      due_date: repeat === "none" ? dueDate || null : null,
      points: Number(points),
    });
    setTitle("");
    onSaved();
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <input placeholder="Co je potřeba udělat?" value={title} onChange={(e) => setTitle(e.target.value)} required />

      <div className="form-row">
        <MemberSelect members={members} value={assignee} onChange={setAssignee} emptyLabel="Kdokoliv" />
        <select value={repeat} onChange={(e) => setRepeat(e.target.value)}>
          <option value="none">Jednou</option>
          <option value="daily">Každý den</option>
          <option value="weekly">Vybrané dny</option>
        </select>
      </div>

      {repeat === "weekly" && (
        <div className="days">
          {WEEKDAYS_SHORT.map((label, i) => (
            <button
              key={label}
              type="button"
              className={weekDays.includes(i + 1) ? "active" : ""}
              onClick={() => toggleDay(i + 1)}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="form-row">
        {repeat === "none" && (
          <label>
            Termín
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
        )}
        <label>
          Body
          <input type="number" min="0" max="100" value={points} onChange={(e) => setPoints(e.target.value)} />
        </label>
      </div>

      <button className="primary">Přidat úkol</button>
    </form>
  );
}
