// Falešné API s ukázkovými daty pro e2e testy (žádná databáze)
const d = (offset) => { const x = new Date(); x.setDate(x.getDate() + offset); const p = (n) => String(n).padStart(2, "0"); return `${x.getFullYear()}-${p(x.getMonth()+1)}-${p(x.getDate())}`; };
const at = (offset, h, m = 0) => { const x = new Date(); x.setDate(x.getDate() + offset); x.setHours(h, m, 0, 0); return x.toISOString(); };
const board = new URLSearchParams(location.search).has("board");
const members = [
  { id: "m1", name: "Roman", color: "#3E7CB1", is_board: false },
  { id: "m2", name: "Máma", color: "#C8577A", is_board: false },
  { id: "m3", name: "Táta", color: "#4C8B5A", is_board: false },
  { id: "m4", name: "Ema", color: "#E08A2E", is_board: false },
  { id: "tb", name: "Tabule", color: "#000", is_board: true },
];
const tasks = [
  { id: "t1", created_by: "m2", title: "Vyvenčit Rexe", assignee_id: "m4", repeat: "daily", week_days: [], points: 2 },
  { id: "t2", created_by: "m1", title: "Vysát obývák", assignee_id: "m1", repeat: "weekly", week_days: [6], points: 5 },
  { id: "t3", created_by: "m3", title: "Nakoupit na víkend", assignee_id: "m3", repeat: "none", week_days: [], due_date: d(0), done_day: d(0), points: 3 },
  { id: "t4", created_by: "m2", title: "Zalít kytky", assignee_id: null, repeat: "daily", week_days: [], points: 1 },
  { id: "t5", created_by: "m2", title: "Uklidit si pokoj", assignee_id: "m4", repeat: "none", week_days: [], due_date: d(-1), done_day: null, points: 5 },
  { id: "t6", created_by: "m1", title: "Vynést tříděný odpad", assignee_id: "m1", repeat: "weekly", week_days: [3, 6], points: 3 },
  { id: "t7", created_by: "m2", title: "Objednat dárek pro babičku", assignee_id: "m2", repeat: "none", week_days: [], due_date: d(0), done_day: null, points: 0 },
  { id: "t8", created_by: "m3", title: "Koupit stromeček", assignee_id: "m3", repeat: "none", week_days: [], due_date: d(3), done_day: null, points: 2 },
  { id: "t9", created_by: "m1", title: "Přihláška na tábor", assignee_id: "m1", repeat: "none", week_days: [], due_date: d(20), done_day: null, points: 0 },
];
const done = [
  { task_id: "t1", day: d(0), done_by: "m4" }, { task_id: "t3", day: d(0), done_by: "m3" },
  { task_id: "t1", day: d(-1), done_by: "m4" }, { task_id: "t1", day: d(-2), done_by: "m4" },
  { task_id: "t6", day: d(-3), done_by: "m1" }, { task_id: "t4", day: d(0), done_by: "m2" },
];
const lists = [{ id: "l1", name: "Nákup", emoji: "🛒" }, { id: "l2", name: "Domácnost", emoji: "🏠" }];
const items = ["Mléko", "Chleba", "Vajíčka", "Máslo", "Jablka", "Toaletní papír", "Kafe", "Granule pro Rexe"].map((t, i) => ({ id: "i" + i, list_id: "l1", text: t, done: i === 7 }));
items.push({ id: "x1", list_id: "l2", text: "Vyměnit žárovku v koupelně", done: false });
const events = [
  { id: "e1", title: "Vánoční trhy na náměstí", starts_at: at(0, 17), ends_at: at(0, 19), all_day: false, member_id: null },
  { id: "e2", title: "Zubař", starts_at: at(2, 8, 30), ends_at: at(2, 9), all_day: false, member_id: "m4" },
  { id: "e3", title: "Vánoční besídka", starts_at: at(4, 0), ends_at: null, all_day: true, member_id: "m4" },
  { id: "e4", title: "Večeře venku", starts_at: at(6, 19), ends_at: at(6, 21), all_day: false, member_id: null },
  { id: "e5", title: "Film s dětmi", starts_at: at(8, 16), ends_at: null, all_day: false, member_id: "m2", sticker: "kino" },
];
const google = [
  { title: "STK", start: at(-1, 9), end: at(-1, 10), allDay: false, memberId: "m3" },
  { title: "Hory – chata", start: d(16), end: d(19), allDay: true, memberId: null },
  { title: "Hokej – zápas", start: at(0, 15), end: at(0, 16, 30), allDay: false, memberId: "m1" },
  { title: "Návštěva u babičky", start: at(1, 14), end: at(1, 18), allDay: false, memberId: "m2" },
  { title: "Porada", start: at(2, 10), end: at(2, 11), allDay: false, memberId: "m3" },
  { title: "Trénink", start: at(3, 17), end: at(3, 18, 30), allDay: false, memberId: "m1" },
];
const messages = [
  { id: "g1", author_id: "m3", text: "Kdo si vzal nabíječku z obýváku? 😅", created_at: at(0, 8, 12) },
  { id: "g2", author_id: "m2", text: "Ve středu přijdu později, večeře v lednici.", created_at: at(-1, 19, 40) },
];
const meals = [{ day: d(0), text: "Svíčková s knedlíkem" }, { day: d(1), text: "Kuřecí řízek a bramborový salát" }];
const ok = (v) => Promise.resolve(structuredClone(v));
export const getMember = () => ok(board ? members[4] : members[0]);
export const getMembers = () => ok(members);
export const getFamily = () => ok({ id: "f", name: "Novákovi", join_code: "K7Q2XM" });
export const getTasks = () => ok(tasks);
export const getTaskDone = () => ok(done);
export const getLists = () => ok(lists);
export const getListItems = () => ok(items);
export const getEvents = () => ok(events);
export const getCalendarEvents = () => ok(google);
const birthdays = [{ id: "b1", name: "Táta", birth_date: "1981-12-18", member_id: "m3" }];
export const getBirthdays = () => ok(birthdays);
export const addBirthday = async (b) => { birthdays.push({ id: "n" + birthdays.length, member_id: null, ...b }); };
export const deleteBirthday = async (id) => { birthdays.splice(birthdays.findIndex((b) => b.id === id), 1); };
export const getCalendarFeeds = () => ok([{ id: "c1", name: "Můj Google Kalendář" }]);
export const getMessages = (n) => ok(messages.slice(0, n));
export const getMeals = () => ok(meals);
const reminders = [{ id: "r1", text: "Vzít Emě přezůvky", remind_at: at(1, 7), repeat: "none", member_id: "m2" }, { id: "r2", text: "Vynést popelnici", remind_at: at(3, 19), repeat: "weekly", member_id: null }];
export const getReminders = () => ok(reminders);
const noop = () => Promise.resolve();

// Zápisy mění data v paměti, aby testy viděly výsledek
export const toggleTask = async (task, day, doneBy) => {
  const t = tasks.find((x) => x.id === task.id);
  if (task.done) {
    for (let i = done.length - 1; i >= 0; i--) if (done[i].task_id === task.id && (task.repeat === "none" || done[i].day === day)) done.splice(i, 1);
    if (t.repeat === "none") t.done_day = null;
  } else {
    done.push({ task_id: task.id, day, done_by: doneBy });
    if (t.repeat === "none") t.done_day = day;
  }
};
export const addTask = async (task) => { tasks.push({ id: "n" + tasks.length, done_day: null, created_by: "m1", ...task }); };
export const updateTask = async (id, fields) => { Object.assign(tasks.find((t) => t.id === id), fields); };
export const deleteTask = async (id) => { tasks.splice(tasks.findIndex((t) => t.id === id), 1); };
export const addListItem = async (listId, text) => { items.push({ id: "n" + items.length, list_id: listId, text, done: false }); };
export const setListItemDone = async (id, isDone) => { items.find((i) => i.id === id).done = isDone; };
export const deleteListItem = async (id) => { items.splice(items.findIndex((i) => i.id === id), 1); };
export const addEvent = async (event) => { events.push({ id: "n" + events.length, ...event }); };
export const addReminder = async (reminder) => { reminders.push({ id: "n" + reminders.length, ...reminder }); };
export const addMessage = async (text) => { messages.unshift({ id: "n" + messages.length, author_id: "m1", text, created_at: new Date().toISOString() }); };

export const sendTestNotification = noop;
const pushSubs = new Set();
export const savePushSubscription = async (endpoint) => { pushSubs.add(endpoint); };
export const hasPushSubscription = async (endpoint) => pushSubs.has(endpoint);
let ntfy = null;
export const getNtfyTopic = () => ok(ntfy && { topic: ntfy });
export const setNtfyTopic = async (topic) => { ntfy = topic; };
export const deleteNtfyTopic = async () => { ntfy = null; };
export const getMyNotifications = () => ok([{ id: "x1", title: "Nový úkol pro tebe", body: "Vysát obývák · zadal(a) Máma", created_at: at(0, 12) }]);
export const addList = noop, deleteList = noop, deleteDoneItems = noop, deleteEvent = noop,
  addCalendarFeed = noop, deleteCalendarFeed = noop, deleteMessage = noop, setMeal = noop,
  deleteReminder = noop, deletePushSubscription = noop, updateMember = noop,
  updateFamily = noop, createFamily = noop, joinFamily = noop;
