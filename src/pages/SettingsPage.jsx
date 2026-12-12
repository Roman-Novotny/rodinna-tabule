// Mobil: nastavení – profil, pozvání rodiny, Google Kalendář, tabule, odhlášení
import { useState } from "react";
import * as api from "../api.js";
import { supabase } from "../supabase.js";
import { useFamily } from "../family.jsx";
import { useLive } from "../lib/useLive.js";
import { Card, ColorPicker, DeleteButton, Empty } from "../components/ui.jsx";
import Icon from "../components/Icon.jsx";
import PushToggle from "../components/PushToggle.jsx";

export default function SettingsPage({ onOpenBoard }) {
  return (
    <>
      <Profile />
      <Invite />
      <CalendarFeeds />
      <Card title="Notifikace">
        <PushToggle />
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
          <DeleteButton label={`Smazat ${feed.name}`} onClick={() => api.deleteCalendarFeed(feed.id).then(reload)} />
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
