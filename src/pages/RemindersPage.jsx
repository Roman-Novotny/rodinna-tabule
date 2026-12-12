// Mobil: připomínky, které přijdou jako notifikace do telefonu.
// Nová připomínka (ReminderForm) se zadává ve spodním panelu z tlačítka +.
import { useState } from "react";
import * as api from "../api.js";
import { useFamily } from "../family.jsx";
import { useLive } from "../lib/useLive.js";
import { Avatar, Card, DeleteButton, Empty, MemberSelect, useConfirm } from "../components/ui.jsx";
import PushToggle from "../components/PushToggle.jsx";
import NtfySetup from "../components/NtfySetup.jsx";

const REPEAT_LABELS = { none: "", daily: " · každý den", weekly: " · každý týden", yearly: " · každý rok" };

export default function RemindersPage() {
  const { findMember } = useFamily();
  const [reminders, reload] = useLive(api.getReminders, ["reminders"]);
  const confirm = useConfirm();

  return (
    <>
      <Card title="Naplánované">
        {reminders && reminders.length === 0 && <Empty>Žádné připomínky</Empty>}
        {reminders?.map((r) => (
          <div key={r.id} className="row">
            <Avatar member={findMember(r.member_id)} size={26} />
            <div className="grow">
              {r.text}
              <small>
                {new Date(r.remind_at).toLocaleString("cs-CZ", { weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}
                {REPEAT_LABELS[r.repeat]}
              </small>
            </div>
            <DeleteButton label={`Smazat ${r.text}`} onClick={async () => (await confirm(`Smazat připomínku „${r.text}“?`)) && api.deleteReminder(r.id).then(reload)} />
          </div>
        ))}
      </Card>

      <Card title="Notifikace">
        <PushToggle />
        <NtfySetup />
      </Card>
    </>
  );
}

// Výchozí čas: za hodinu, ve formátu pro <input type="datetime-local">
function inOneHour() {
  const date = new Date(Date.now() + 60 * 60 * 1000);
  date.setMinutes(0);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function ReminderForm({ onSaved }) {
  const { me, members } = useFamily();
  const [text, setText] = useState("");
  const [when, setWhen] = useState(inOneHour());
  const [member, setMember] = useState(me.id);
  const [repeat, setRepeat] = useState("none");

  async function handleSubmit(e) {
    e.preventDefault();
    await api.addReminder({
      text,
      remind_at: new Date(when).toISOString(), // datetime-local = místní čas
      member_id: member,
      repeat,
    });
    onSaved();
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <input placeholder="Na co připomenout?" value={text} onChange={(e) => setText(e.target.value)} required autoFocus />
      <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} required />
      <div className="form-row">
        <MemberSelect members={members} value={member} onChange={setMember} emptyLabel="Všem" />
        <select value={repeat} onChange={(e) => setRepeat(e.target.value)}>
          <option value="none">Jednou</option>
          <option value="daily">Každý den</option>
          <option value="weekly">Každý týden</option>
          <option value="yearly">Každý rok</option>
        </select>
      </div>
      <button className="primary">Naplánovat</button>
    </form>
  );
}
