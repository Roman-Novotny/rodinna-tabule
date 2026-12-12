// Všechna práce s databází na jednom místě.
// Každá funkce vrací data, nebo vyhodí chybu.
import { supabase } from "./supabase.js";

// Pomocník: z odpovědi Supabase vrátí data, nebo vyhodí chybu
async function run(query) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

// ---------------------------------------------------------------------
// Rodina a členové
// ---------------------------------------------------------------------
export function getMember(userId) {
  return run(supabase.from("members").select("*").eq("id", userId).maybeSingle());
}

export function getMembers() {
  return run(supabase.from("members").select("*").order("created_at"));
}

export function getFamily() {
  return run(supabase.from("families").select("*").single());
}

export function createFamily(familyName, memberName, color) {
  return run(supabase.rpc("create_family", { family_name: familyName, member_name: memberName, member_color: color }));
}

export function joinFamily(code, memberName, color, isBoard) {
  return run(supabase.rpc("join_family", { code, member_name: memberName, member_color: color, board: isBoard }));
}

export function updateMember(id, fields) {
  return run(supabase.from("members").update(fields).eq("id", id));
}

export function updateFamily(id, fields) {
  return run(supabase.from("families").update(fields).eq("id", id));
}

// ---------------------------------------------------------------------
// Úkoly
// ---------------------------------------------------------------------

// Všechny úkoly kromě jednorázových splněných před "fromDay"
export function getTasks(fromDay) {
  return run(
    supabase.from("tasks").select("*").or(`done_day.is.null,done_day.gte.${fromDay}`).order("created_at")
  );
}

export function getTaskDone(fromDay) {
  return run(supabase.from("task_done").select("*").gte("day", fromDay));
}

export function addTask(task) {
  return run(supabase.from("tasks").insert(task));
}

// Moje upozornění za poslední 3 dny (nový úkol, událost…)
export function getMyNotifications() {
  const since = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
  return run(supabase.from("notifications").select("*").gte("created_at", since).order("created_at", { ascending: false }).limit(10));
}

// Upozornění přes aplikaci ntfy: můj tajný kanál (null = vypnuto)
export function getNtfyTopic() {
  return run(supabase.from("ntfy_topics").select("topic").maybeSingle());
}

export function setNtfyTopic(topic) {
  return run(supabase.from("ntfy_topics").upsert({ topic }, { onConflict: "member_id" }));
}

export async function deleteNtfyTopic() {
  const { data } = await supabase.auth.getUser();
  return run(supabase.from("ntfy_topics").delete().eq("member_id", data.user.id));
}

// Zkušební upozornění sobě (přijde do minuty)
export function sendTestNotification() {
  return run(supabase.rpc("send_test_notification"));
}

// Úprava úkolu (smí jen ten, kdo ho zadal – hlídá databáze)
export function updateTask(id, fields) {
  return run(supabase.from("tasks").update(fields).eq("id", id));
}

export function deleteTask(id) {
  return run(supabase.from("tasks").delete().eq("id", id));
}

// Odškrtnout / vrátit úkol. "task.done" říká, jestli je teď splněný.
export async function toggleTask(task, day, doneBy) {
  if (task.done) {
    let query = supabase.from("task_done").delete().eq("task_id", task.id);
    if (task.repeat !== "none") query = query.eq("day", day);
    await run(query);
    if (task.repeat === "none") await run(supabase.from("tasks").update({ done_day: null }).eq("id", task.id));
  } else {
    await run(supabase.from("task_done").insert({ task_id: task.id, day, done_by: doneBy }));
    if (task.repeat === "none") await run(supabase.from("tasks").update({ done_day: day }).eq("id", task.id));
  }
}

// ---------------------------------------------------------------------
// Seznamy
// ---------------------------------------------------------------------
export function getLists() {
  return run(supabase.from("lists").select("*").order("sort").order("created_at"));
}

export function getListItems() {
  return run(supabase.from("list_items").select("*").order("created_at"));
}

export function addList(name, emoji) {
  return run(supabase.from("lists").insert({ name, emoji, sort: 99 }));
}

export function deleteList(id) {
  return run(supabase.from("lists").delete().eq("id", id));
}

export function addListItem(listId, text) {
  return run(supabase.from("list_items").insert({ list_id: listId, text }));
}

export function setListItemDone(id, done) {
  return run(supabase.from("list_items").update({ done }).eq("id", id));
}

export function deleteListItem(id) {
  return run(supabase.from("list_items").delete().eq("id", id));
}

export function deleteDoneItems(listId) {
  return run(supabase.from("list_items").delete().eq("list_id", listId).eq("done", true));
}

// ---------------------------------------------------------------------
// Události (naše) + Google Kalendář (přes edge funkci)
// ---------------------------------------------------------------------
export function getEvents(from, to) {
  return run(
    supabase.from("events").select("*")
      .lt("starts_at", to.toISOString())
      .or(`ends_at.gte.${from.toISOString()},starts_at.gte.${from.toISOString()}`)
      .order("starts_at")
  );
}

export function addEvent(event) {
  return run(supabase.from("events").insert(event));
}

export function deleteEvent(id) {
  return run(supabase.from("events").delete().eq("id", id));
}

// ---------------------------------------------------------------------
// Narozeniny (zobrazují se v kalendáři každý rok)
// ---------------------------------------------------------------------
export function getBirthdays() {
  return run(supabase.from("birthdays").select("*").order("birth_date"));
}

export function addBirthday(birthday) {
  return run(supabase.from("birthdays").insert(birthday));
}

export function deleteBirthday(id) {
  return run(supabase.from("birthdays").delete().eq("id", id));
}

export async function getCalendarEvents(from, to) {
  const { data, error } = await supabase.functions.invoke("calendar", {
    body: { from: from.toISOString(), to: to.toISOString() },
  });
  if (error) throw new Error(error.message);
  return data.events;
}

export function getCalendarFeeds() {
  return run(supabase.from("calendar_feeds").select("*").order("created_at"));
}

export function addCalendarFeed(name, icsUrl) {
  return run(supabase.from("calendar_feeds").insert({ name, ics_url: icsUrl }));
}

export function deleteCalendarFeed(id) {
  return run(supabase.from("calendar_feeds").delete().eq("id", id));
}

// ---------------------------------------------------------------------
// Nástěnka: vzkazy a jídelníček
// ---------------------------------------------------------------------
export function getMessages(limit) {
  return run(supabase.from("messages").select("*").order("created_at", { ascending: false }).limit(limit));
}

export function addMessage(text) {
  return run(supabase.from("messages").insert({ text }));
}

export function deleteMessage(id) {
  return run(supabase.from("messages").delete().eq("id", id));
}

export function getMeals(fromDay, toDay) {
  return run(supabase.from("meals").select("*").gte("day", fromDay).lte("day", toDay));
}

// Prázdný text = smazat jídlo z jídelníčku
export function setMeal(day, text) {
  if (text.trim() === "") return run(supabase.from("meals").delete().eq("day", day));
  return run(supabase.from("meals").upsert({ day, text: text.trim() }, { onConflict: "family_id,day" }));
}

// ---------------------------------------------------------------------
// Připomínky a notifikace
// ---------------------------------------------------------------------
export function getReminders() {
  return run(supabase.from("reminders").select("*").is("sent_at", null).order("remind_at"));
}

export function addReminder(reminder) {
  return run(supabase.from("reminders").insert(reminder));
}

export function deleteReminder(id) {
  return run(supabase.from("reminders").delete().eq("id", id));
}

// Uloží odběr tohoto telefonu mně (převezme ho i od jiného člena, který tu byl přihlášený)
export function savePushSubscription(endpoint, p256dh, auth) {
  return run(supabase.rpc("save_push_subscription", { p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth }));
}

// Zná server tenhle telefon jako můj?
export async function hasPushSubscription(endpoint) {
  const row = await run(supabase.from("push_subscriptions").select("endpoint").eq("endpoint", endpoint).maybeSingle());
  return Boolean(row);
}

export function deletePushSubscription(endpoint) {
  return run(supabase.from("push_subscriptions").delete().eq("endpoint", endpoint));
}
