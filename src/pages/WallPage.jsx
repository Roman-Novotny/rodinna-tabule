// Mobil: nástěnka – vzkazy pro rodinu a jídelníček na týden
import { useState } from "react";
import * as api from "../api.js";
import { useFamily } from "../family.jsx";
import { useLive } from "../lib/useLive.js";
import { toDay, addDays, dayLabel } from "../lib/dates.js";
import { Avatar, Card, Empty } from "../components/ui.jsx";

export default function WallPage() {
  return (
    <>
      <Messages />
      <Meals />
    </>
  );
}

function Messages() {
  const { me, findMember } = useFamily();
  const [messages, reload] = useLive(() => api.getMessages(30), ["messages"]);
  const [text, setText] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    await api.addMessage(text.trim());
    setText("");
    reload();
  }

  return (
    <Card title="📌 Vzkazy">
      <form className="inline-form" onSubmit={handleSubmit}>
        <input placeholder="Napiš vzkaz pro rodinu…" value={text} onChange={(e) => setText(e.target.value)} required />
        <button className="primary">Poslat</button>
      </form>
      {messages && messages.length === 0 && <Empty>Zatím žádné vzkazy</Empty>}
      {messages?.map((msg) => (
        <div key={msg.id} className="row message">
          <Avatar member={findMember(msg.author_id)} size={28} />
          <div className="grow">
            {msg.text}
            <small>{new Date(msg.created_at).toLocaleString("cs-CZ", { weekday: "short", hour: "2-digit", minute: "2-digit" })}</small>
          </div>
          {msg.author_id === me.id && (
            <button className="delete" onClick={() => api.deleteMessage(msg.id).then(reload)}>✕</button>
          )}
        </div>
      ))}
    </Card>
  );
}

function Meals() {
  const today = toDay();
  const lastDay = addDays(today, 6);
  const [meals, reload] = useLive(() => api.getMeals(today, lastDay), ["meals"], [today]);

  if (!meals) return null;

  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(today, i));

  return (
    <Card title="🍲 Jídelníček">
      {days.map((day) => {
        const meal = meals.find((m) => m.day === day);
        return (
          <label key={day + (meal?.text || "")} className="meal">
            <span>{dayLabel(day, today)}</span>
            <input
              defaultValue={meal?.text || ""}
              placeholder="Co se bude vařit?"
              onBlur={(e) => e.target.value !== (meal?.text || "") && api.setMeal(day, e.target.value).then(reload)}
            />
          </label>
        );
      })}
    </Card>
  );
}
