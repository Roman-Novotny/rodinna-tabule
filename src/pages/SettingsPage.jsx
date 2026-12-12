// Mobil: nastavení – profil, pozvání rodiny, Google Kalendář, tabule, odhlášení
import { useState } from "react";
import * as api from "../api.js";
import { supabase } from "../supabase.js";
import { useFamily } from "../family.jsx";
import { useLive } from "../lib/useLive.js";
import { Card, ColorPicker, DeleteButton, Empty, MemberSelect, useConfirm } from "../components/ui.jsx";
import { toDay, fromDay } from "../lib/dates.js";
import { nextBirthday } from "../lib/month.js";
import Sticker from "../components/Sticker.jsx";
import Icon from "../components/Icon.jsx";
import PushToggle from "../components/PushToggle.jsx";
import NtfySetup from "../components/NtfySetup.jsx";

export default function SettingsPage({ onOpenBoard }) {
  return (
    <>
      <Profile />
      <Invite />
      <CalendarFeeds />
      <Birthdays />
      <Card title="Notifikace">
        <PushToggle />
        <NtfySetup />
      </Card>
      <Card title="Zobrazení">
        <p className="note">Přepne toto zařízení na velkou tabuli (jako na tabletu).</p>
        <button onClick={onOpenBoard}>Zobrazit tabuli</button>
      </Card>
      <button className="logout" onClick={() => supabase.auth.signOut()}>Odhlásit se</button>
    </>
  );
}

function Profile() {
  const { me } = useFamily();
  const [name, setName] = useState(me.name);

  return (
    <Card title="Můj profil">
      <div className="form">
        <input value={name} onChange={(e) => setName(e.target.value)} onBlur={() => api.updateMember(me.id, { name })} />
        <ColorPicker value={me.color} onChange={(color) => api.updateMember(me.id, { color })} />
      </div>
    </Card>
  );
}

function Invite() {
  const { family, members } = useFamily();

  return (
    <Card title="Rodina">
      <p>Členové: {members.map((m) => m.name).join(", ")}</p>
      <p className="note">
        Ostatní se zaregistrují v aplikaci a zadají tento kód. Stejně připojíš i tablet (zaškrtni „Tohle zařízení je tabule“).
      </p>
      <div className="join-code">{family.join_code}</div>
    </Card>
  );
}

function CalendarFeeds() {
  const [feeds, reload] = useLive(api.getCalendarFeeds, []);
  const confirm = useConfirm();
  const [name, setName] = useState("Můj Google Kalendář");
  const [url, setUrl] = useState("");
  const [showHelp, setShowHelp] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    await api.addCalendarFeed(name, url.trim());
    setUrl("");
    reload();
  }

  return (
    <Card
      title="Google Kalendář"
      action={<button className="link" onClick={() => setShowHelp(!showHelp)}>Jak na to?</button>}
    >
      {showHelp && (
        <ol className="help">
          <li>Na počítači otevři calendar.google.com</li>
          <li>Vlevo u kalendáře: ⋮ → Nastavení a sdílení</li>
          <li>Sjeď dolů na „Tajná adresa ve formátu iCal“ a zkopíruj ji</li>
          <li>Vlož ji sem. Adresu uvidíš jen ty, ostatní uvidí jen události.</li>
        </ol>
      )}

      {feeds && feeds.length === 0 && <Empty>Zatím žádný kalendář</Empty>}
      {feeds?.map((feed) => (
        <div key={feed.id} className="row">
          <Icon name="kalendar" size={20} />
          <span className="grow">{feed.name}</span>
          <DeleteButton label={`Smazat ${feed.name}`} onClick={async () => (await confirm(`Odebrat kalendář „${feed.name}“? Jeho události zmizí z aplikace.`, "Odebrat")) && api.deleteCalendarFeed(feed.id).then(reload)} />
        </div>
      ))}

      <form className="form" onSubmit={handleSubmit}>
        <input placeholder="Název" value={name} onChange={(e) => setName(e.target.value)} required />
        <input
          placeholder="https://calendar.google.com/calendar/ical/…/basic.ics"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          type="url"
          required
        />
        <button className="primary">Přidat kalendář</button>
      </form>
    </Card>
  );
}

// Narozeniny: ukazují se v kalendáři každý rok; volitelně připomínka den předem
function Birthdays() {
  const { members, findMember } = useFamily();
  const [birthdays, reload] = useLive(api.getBirthdays, ["birthdays"]);
  const confirm = useConfirm();
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [member, setMember] = useState(null);
  const [remind, setRemind] = useState(true);

  async function handleSubmit(e) {
    e.preventDefault();
    await api.addBirthday({ name: name.trim(), birth_date: birthDate, member_id: member });

    // Připomínka "Zítra má narozeniny …" den předem v 18:00, opakuje se každý rok
    if (remind) {
      const when = fromDay(nextBirthday(birthDate, toDay()));
      when.setDate(when.getDate() - 1);
      when.setHours(18, 0, 0, 0);
      await api.addReminder({ text: `Zítra má narozeniny ${name.trim()}`, remind_at: when.toISOString(), member_id: null, repeat: "yearly" });
    }
    setName("");
    setBirthDate("");
    setMember(null);
    reload();
  }

  return (
    <Card title="Narozeniny">
      {birthdays && birthdays.length === 0 && <Empty>Zatím žádné narozeniny</Empty>}
      {birthdays?.map((b) => (
        <div key={b.id} className="row">
          <Sticker id="narozeniny" size={26} />
          <div className="grow">
            {b.name}
            <small>{fromDay(b.birth_date).toLocaleDateString("cs-CZ")}{findMember(b.member_id) && ` · ${findMember(b.member_id).name}`}</small>
          </div>
          <DeleteButton label={`Smazat narozeniny ${b.name}`} onClick={async () => (await confirm(`Smazat narozeniny – ${b.name}?`)) && api.deleteBirthday(b.id).then(reload)} />
        </div>
      ))}

      <form className="form" onSubmit={handleSubmit}>
        <input placeholder="Jméno (např. Babička)" value={name} onChange={(e) => setName(e.target.value)} required />
        <div className="form-row">
          <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} required aria-label="Datum narození" />
          <MemberSelect members={members} value={member} onChange={setMember} emptyLabel="Není v aplikaci" />
        </div>
        <label className="check">
          <input type="checkbox" checked={remind} onChange={(e) => setRemind(e.target.checked)} />
          Připomenout den předem (každý rok)
        </label>
        <button className="primary">Přidat narozeniny</button>
      </form>
    </Card>
  );
}
