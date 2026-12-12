// Mobil: nástěnka – vzkazy pro rodinu (papírky) a jídelníček na týden.
// Nový vzkaz (MessageForm) se píše ve spodním panelu z tlačítka +.
import { useState } from "react";
import * as api from "../api.js";
import { useFamily } from "../family.jsx";
import { useLive } from "../lib/useLive.js";
import { toDay, addDays, dayLabel } from "../lib/dates.js";
import { Avatar, Card, DeleteButton, SectionTitle, useConfirm } from "../components/ui.jsx";
import Icon from "../components/Icon.jsx";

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
  const confirm = useConfirm();

  return (
    <>
      <SectionTitle><Icon name="vzkaz" size={16} /> Vzkazy</SectionTitle>
      {messages && messages.length === 0 && <p className="empty-card">Zatím žádné vzkazy</p>}
      <div className="notes">
        {messages?.map((msg) => (
          <div key={msg.id} className="note-paper small">
            <p>{msg.text}</p>
            <div className="note-from">
              <Avatar member={findMember(msg.author_id)} size={18} />
              <span className="grow">
                {findMember(msg.author_id)?.name} ·{" "}
                {new Date(msg.created_at).toLocaleString("cs-CZ", { weekday: "short", hour: "2-digit", minute: "2-digit" })}
              </span>
              {msg.author_id === me.id && (
                <DeleteButton label="Smazat vzkaz" onClick={async () => (await confirm("Smazat tenhle vzkaz?")) && api.deleteMessage(msg.id).then(reload)} />
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function Meals() {
  const today = toDay();
  const lastDay = addDays(today, 6);
  const [meals, reload] = useLive(() => api.getMeals(today, lastDay), ["meals"], [today]);

  if (!meals) return null;

  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(today, i));

  return (
    <>
      <SectionTitle><Icon name="vareni" size={16} /> Jídelníček</SectionTitle>
      <Card>
        {days.map((day) => {
          const meal = meals.find((m) => m.day === day);
          return (
            <label key={day + (meal?.text || "")} className="meal-row">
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
    </>
  );
}

// Nový vzkaz (ve spodním panelu)
export function MessageForm({ onSaved }) {
  const [text, setText] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    await api.addMessage(text.trim());
    onSaved();
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <textarea placeholder="Napiš vzkaz pro rodinu…" value={text} onChange={(e) => setText(e.target.value)} rows={3} required autoFocus />
      <button className="primary">Poslat</button>
    </form>
  );
}

