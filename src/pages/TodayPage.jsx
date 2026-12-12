// Mobil: Dnes – můj postup, nejbližší událost, moje úkoly, nadcházející úkoly, nákup.
// Formulář nového úkolu (TaskForm) se otevírá ve spodním panelu z tlačítka +.
import { useState } from "react";
import * as api from "../api.js";
import { useFamily } from "../family.jsx";
import { useLive } from "../lib/useLive.js";
import { useCalendar } from "../lib/useCalendar.js";
import { toDay, fromDay, weekStart, dayLabel, formatTime, WEEKDAYS_SHORT } from "../lib/dates.js";
import { tasksForDay, upcomingTasks, weeklyPoints } from "../lib/tasks.js";
import { describeRepeat, lateLabel, plural, shortCountdown } from "../lib/texts.js";
import { Avatar, DeleteButton, MemberSelect, Ring, SectionTitle, Sheet, TaskCard, useConfirm } from "../components/ui.jsx";
import Icon from "../components/Icon.jsx";

export default function TodayPage({ onOpenLists, onOpenBoard }) {
  const { me, members, findMember } = useFamily();
  const now = new Date();
  const today = toDay(now);
  const fromDayValue = weekStart(today);

  const [data, reload] = useLive(
    async () => ({ tasks: await api.getTasks(fromDayValue), done: await api.getTaskDone(fromDayValue) }),
    ["tasks", "task_done"],
    [today]
  );
  const [showAll, setShowAll] = useState(false);
  const [editing, setEditing] = useState(null); // upravovaný úkol
  const [menuTask, setMenuTask] = useState(null); // úkol s otevřenou nabídkou ⋯
  const confirm = useConfirm();

  if (!data) return <p className="loading">Načítám…</p>;

  const todayTasks = tasksForDay(data.tasks, data.done, today);
  const mine = todayTasks
    .filter((t) => t.assignee_id === me.id || t.assignee_id === null)
    .sort((a, b) => a.done - b.done); // splněné dolů
  const others = todayTasks.filter((t) => t.assignee_id !== me.id && t.assignee_id !== null);
  const upcoming = upcomingTasks(data.tasks, today);
  const ranking = weeklyPoints(data.tasks, data.done, members, fromDayValue);

  // Body dostane ten, komu úkol patří (u "kdokoliv" ten, kdo ho odškrtl)
  async function toggle(task) {
    await api.toggleTask(task, today, task.assignee_id || me.id);
    reload();
  }

  // Upravit smí jen zadavatel, smazat zadavatel nebo ten, komu úkol patří (hlídá i databáze)
  const canEdit = (task) => task.created_by === me.id;
  const canDelete = (task) => task.created_by === me.id || task.assignee_id === me.id;
  const menuFor = (task) => (canEdit(task) || canDelete(task) ? setMenuTask : undefined);

  async function removeTask(task) {
    if (await confirm(`Smazat úkol „${task.title}“? Zmizí i z tabule.`)) {
      await api.deleteTask(task.id);
      reload();
    }
  }

  // Popisek pod názvem úkolu
  function noteFor(task) {
    const late = lateLabel(task, today);
    if (late) return late;
    if (task.assignee_id === null) return "kdokoliv";
    return describeRepeat(task);
  }

  return (
    <>
      <ForYou />
      <Progress tasks={mine} ranking={ranking} />
      <NextEvent now={now} today={today} />

      <SectionTitle action={showAll ? "Méně" : "Všechny"} onAction={() => setShowAll(!showAll)}>
        Moje úkoly
      </SectionTitle>
      {mine.length === 0 && <p className="empty-card">Dnes nic. Užij si den!</p>}
      {mine.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          color={me.color}
          note={noteFor(task)}
          late={!!lateLabel(task, today)}
          onToggle={toggle}
          side={task.assignee_id === null && <Avatar member={null} size={24} />}
          onMenu={menuFor(task)}
        />
      ))}

      <ShoppingLink onOpen={onOpenLists} />
      {/* Celý přehled rodiny jako na tabletu */}
      <SectionTitle action="Otevřít" onAction={onOpenBoard}>
        <Icon name="domov" size={16} /> Rodinná tabule
      </SectionTitle>

      {upcoming.length > 0 && (
        <>
          <SectionTitle>Nadcházející</SectionTitle>
          {/* Odškrtnutí = hotovo dřív (body se připíšou dnes) */}
          {upcoming.map((task) => {
            const member = findMember(task.assignee_id);
            return (
              <TaskCard
                key={task.id}
                task={task}
                color={member?.color || me.color}
                note={dayLabel(task.due_date, today)}
                onToggle={toggle}
                side={<Avatar member={member} size={24} />}
                onMenu={menuFor(task)}
              />
            );
          })}
        </>
      )}

      {showAll && (
        <>
          {others.length > 0 && <SectionTitle>Ostatní dnes</SectionTitle>}
          {others.map((task) => {
            const member = findMember(task.assignee_id);
            return (
              <TaskCard
                key={task.id}
                task={task}
                color={member?.color}
                note={noteFor(task)}
                late={!!lateLabel(task, today)}
                onToggle={toggle}
                side={<Avatar member={member} size={24} />}
                onMenu={menuFor(task)}
              />
            );
          })}

          <SectionTitle>Všechny úkoly</SectionTitle>
          <section className="card">
            {data.tasks.map((task) => (
              <div key={task.id} className="row">
                <Avatar member={findMember(task.assignee_id)} size={26} />
                <div className="grow">
                  {task.title}
                  <small>
                    {repeatSummary(task)}{task.points > 0 && ` · ${task.points} b.`}
                    {findMember(task.created_by) && ` · zadal(a) ${findMember(task.created_by).name}`}
                  </small>
                </div>
                <div className="row-actions">
                  {canEdit(task) && (
                    <button className="link" onClick={() => setEditing(task)} aria-label={`Upravit úkol ${task.title}`}>Upravit</button>
                  )}
                  {canDelete(task) && (
                    <DeleteButton label={`Smazat úkol ${task.title}`} onClick={() => removeTask(task)} />
                  )}
                </div>
              </div>
            ))}
          </section>
        </>
      )}

      {menuTask && (
        <Sheet title={menuTask.title} onClose={() => setMenuTask(null)}>
          <div className="menu-actions">
            {canEdit(menuTask) && (
              <button onClick={() => { setEditing(menuTask); setMenuTask(null); }}>Upravit úkol</button>
            )}
            {canDelete(menuTask) && (
              <button className="danger-text" onClick={() => { const task = menuTask; setMenuTask(null); removeTask(task); }}>
                Smazat úkol
              </button>
            )}
          </div>
          <p className="note">
            {canEdit(menuTask) ? "Úkol jsi zadal(a) ty." : "Úkol patří tobě, upravit ho může jen ten, kdo ho zadal."}
          </p>
        </Sheet>
      )}

      {editing && (
        <Sheet title="Upravit úkol" onClose={() => setEditing(null)}>
          <TaskForm
            task={editing}
            onSaved={() => {
              setEditing(null);
              reload();
            }}
          />
        </Sheet>
      )}
    </>
  );
}

// Karta „Pro tebe“: nová upozornění (úkol, událost…), dokud je člověk neoznačí jako přečtená.
// Kdy naposledy četl, si pamatuje telefon.
const SEEN_KEY = "notificationsSeen";

function ForYou() {
  const [notes] = useLive(api.getMyNotifications, ["notifications"]);
  const [seen, setSeen] = useState(() => {
    try {
      return localStorage.getItem(SEEN_KEY) || "";
    } catch {
      return "";
    }
  });

  const fresh = (notes || []).filter((n) => n.created_at > seen && n.title !== "Zkušební upozornění");
  if (fresh.length === 0) return null;

  function markSeen() {
    const now = new Date().toISOString();
    try {
      localStorage.setItem(SEEN_KEY, now);
    } catch {
      // nevadí
    }
    setSeen(now);
  }

  return (
    <section className="for-you" aria-label="Pro tebe">
      <div className="for-you-head">
        <h2><Icon name="pripominky" size={18} /> Pro tebe</h2>
        <button className="link" onClick={markSeen}>Přečteno</button>
      </div>
      {fresh.map((n) => (
        <div key={n.id} className="for-you-item">
          <b>{n.title}</b>
          <small>{n.body}</small>
        </div>
      ))}
    </section>
  );
}

// Karta postupu v mé barvě: kroužek, kolik zbývá, body a kdo vede
function Progress({ tasks, ranking }) {
  const { me } = useFamily();
  const done = tasks.filter((t) => t.done).length;
  const left = tasks.length - done;

  const myPoints = ranking.find((r) => r.member.id === me.id)?.points || 0;
  const leader = ranking[0];
  let leaderText = "";
  if (leader && leader.points > 0) {
    leaderText = leader.member.id === me.id || leader.points === myPoints ? " · vedeš!" : ` · ${leader.member.name} vede s ${leader.points}`;
  }

  return (
    <section className="hero" style={{ background: me.color }}>
      <Ring done={done} total={tasks.length} size={70} stroke={7} color="#fff" track="rgba(255,255,255,.25)" className="hero-ring" />
      <div>
        <h2>{left > 0 ? `Ještě ${left} ${plural(left, "úkol", "úkoly", "úkolů")}` : tasks.length > 0 ? "Hotovo!" : "Dnes volno"}</h2>
        <p>
          Tento týden máš <Icon name="hvezda" size={15} /> {myPoints} {plural(myPoints, "bod", "body", "bodů")}
          {leaderText}
        </p>
      </div>
    </section>
  );
}

// Nejbližší událost (moje nebo celé rodiny) s odpočtem a další událostí dne
function NextEvent({ now, today }) {
  const { me } = useFamily();
  const calendar = useCalendar(today, 7);
  const mineOrFamily = (e) => e.memberId === me.id || !e.memberId;

  let found = null;
  for (const { day, events } of calendar.days) {
    const list = events.filter(mineOrFamily).filter((e) => day !== today || (!e.allDay && new Date(e.end || e.start) > now));
    if (list.length > 0) {
      found = { day, event: list[0], then: list.slice(1).find((e) => !e.allDay) };
      break;
    }
  }
  if (!found) return null;

  const { day, event, then } = found;
  const start = new Date(event.start);
  const time = event.allDay ? "celý den" : formatTime(event.start);
  const sub = day === today ? (start > now ? shortCountdown(now, start) : "teď") : dayLabel(day, today);

  return (
    <section className="next-event">
      <div className="next-time" style={{ "--c": me.color }}>
        {time}
        <small>{sub}</small>
      </div>
      <div className="grow">
        <b>{event.title}</b>
        {then && (
          <p>Pak {formatTime(then.start)} {then.title}{!then.memberId && " s celou rodinou"}</p>
        )}
      </div>
    </section>
  );
}

// "Nákup · 7  Otevřít ›"
function ShoppingLink({ onOpen }) {
  const [data] = useLive(
    async () => ({ lists: await api.getLists(), items: await api.getListItems() }),
    ["lists", "list_items"]
  );
  if (!data || data.lists.length === 0) return null;
  const list = data.lists[0];
  const count = data.items.filter((i) => i.list_id === list.id && !i.done).length;

  return (
    <SectionTitle action="Otevřít" onAction={onOpen}>
      <Icon name="nakup" size={16} /> {list.name} · {count}
    </SectionTitle>
  );
}

function repeatSummary(task) {
  if (task.repeat !== "none") return describeRepeat(task);
  if (task.due_date) return "do " + fromDay(task.due_date).toLocaleDateString("cs-CZ");
  return "jednorázově";
}

// Formulář nového úkolu (ve spodním panelu)
// Formulář úkolu (ve spodním panelu). Bez "task" = nový úkol, s "task" = úprava.
// Nový úkol jde zadat víc lidem: každý dostane vlastní kopii (vlastní odškrtnutí a body).
export function TaskForm({ onSaved, task = null }) {
  const { members } = useFamily();
  const [title, setTitle] = useState(task?.title || "");
  const [assignees, setAssignees] = useState(task?.assignee_id ? [task.assignee_id] : []); // [] = kdokoliv
  const [repeat, setRepeat] = useState(task?.repeat || "none");
  const [weekDays, setWeekDays] = useState(task?.week_days || []);
  const [dueDate, setDueDate] = useState(task ? task.due_date || "" : toDay());
  const [points, setPoints] = useState(task?.points || 0);

  function toggleAssignee(id) {
    setAssignees(assignees.includes(id) ? assignees.filter((a) => a !== id) : [...assignees, id]);
  }

  function toggleDay(day) {
    setWeekDays(weekDays.includes(day) ? weekDays.filter((d) => d !== day) : [...weekDays, day].sort());
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (repeat === "weekly" && weekDays.length === 0) return alert("Vyber aspoň jeden den.");

    const fields = {
      title,
      repeat,
      week_days: repeat === "weekly" ? weekDays : [],
      due_date: repeat === "none" ? dueDate || null : null,
      points: Number(points),
    };

    if (task) {
      await api.updateTask(task.id, { ...fields, assignee_id: assignees[0] || null });
    } else {
      // Jeden úkol pro každého vybraného (nikdo vybraný = kdokoliv)
      for (const assignee of assignees.length > 0 ? assignees : [null]) {
        await api.addTask({ ...fields, assignee_id: assignee });
      }
    }
    onSaved();
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <input placeholder="Co je potřeba udělat?" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />

      {task ? (
        <MemberSelect members={members} value={assignees[0] || null} onChange={(id) => setAssignees(id ? [id] : [])} emptyLabel="Kdokoliv" />
      ) : (
        <div className="assignees" role="group" aria-label="Pro koho">
          {members.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={assignees.includes(m.id)}
              className={assignees.includes(m.id) ? "active" : ""}
              onClick={() => toggleAssignee(m.id)}
            >
              <Avatar member={m} size={24} /> {m.name}
            </button>
          ))}
          <span className="hint">{assignees.length === 0 ? "nikdo vybraný = kdokoliv" : assignees.length > 1 ? "každý dostane svůj" : ""}</span>
        </div>
      )}

      <div className="form-row">
        <select value={repeat} onChange={(e) => setRepeat(e.target.value)} aria-label="Opakování">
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

      <button className="primary">{task ? "Uložit změny" : "Přidat úkol"}</button>
    </form>
  );
}
