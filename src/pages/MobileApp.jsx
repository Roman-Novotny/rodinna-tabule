// Mobilní aplikace: obrazovky přepínané spodní lištou,
// tlačítko + otevře výběr a pak formulář ve spodním panelu.
import { useEffect, useState } from "react";
import { syncPush } from "../lib/push.js";
import { useFamily } from "../family.jsx";
import { vocative } from "../lib/texts.js";
import { Avatar, Sheet } from "../components/ui.jsx";
import Icon from "../components/Icon.jsx";
import TodayPage, { TaskForm } from "./TodayPage.jsx";
import CalendarPage from "./CalendarPage.jsx";
import EventForm from "../components/EventForm.jsx";
import ListsPage, { ListItemForm } from "./ListsPage.jsx";
import WallPage, { MessageForm } from "./WallPage.jsx";
import RemindersPage, { ReminderForm } from "./RemindersPage.jsx";
import SettingsPage from "./SettingsPage.jsx";

const TABS = [
  { id: "today", icon: "dnes", label: "Dnes" },
  { id: "calendar", icon: "kalendar", label: "Kalendář" },
  { id: "lists", icon: "nakup", label: "Seznamy" },
  { id: "wall", icon: "nastenka", label: "Nástěnka" },
  { id: "reminders", icon: "pripominky", label: "Připomínky" },
];

// Co jde přidat přes tlačítko +
const ADD_OPTIONS = [
  { id: "task", icon: "dnes", label: "Úkol", title: "Nový úkol", Form: TaskForm },
  { id: "event", icon: "kalendar", label: "Událost", title: "Nová událost", Form: EventForm },
  { id: "item", icon: "nakup", label: "Položka nákupu", title: "Nová položka", Form: ListItemForm },
  { id: "message", icon: "vzkaz", label: "Vzkaz", title: "Nový vzkaz", Form: MessageForm },
  { id: "reminder", icon: "pripominky", label: "Připomínka", title: "Nová připomínka", Form: ReminderForm },
];

export default function MobileApp({ onOpenBoard }) {
  const { me } = useFamily();
  const [tab, setTab] = useState("today");
  const [adding, setAdding] = useState(null); // null | "menu" | id z ADD_OPTIONS
  const [version, setVersion] = useState(0); // po uložení znovu načte obrazovku

  // Při otevření aplikace zkontrolovat a uložit odběr notifikací (opraví vyměněný odběr)
  useEffect(() => {
    syncPush().catch((err) => console.warn("Odběr notifikací se neobnovil:", err.message));
  }, []);

  const option = ADD_OPTIONS.find((o) => o.id === adding);
  const today = new Date().toLocaleDateString("cs-CZ", { weekday: "long", day: "numeric", month: "long" });

  function saved() {
    setAdding(null);
    setVersion(version + 1);
  }

  return (
    <div className="mobile">
      {tab !== "calendar" && (
      <header className="topbar">
        <div>
          <small className="topbar-date">{today}</small>
          <h1>Ahoj, {vocative(me.name)}</h1>
        </div>
        <button className="icon-button" onClick={() => setTab("settings")} aria-label="Nastavení">
          <Avatar member={me} size={44} />
        </button>
      </header>
      )}

      <main className={"content" + (tab === "calendar" ? " no-topbar" : "")} key={version}>
        {tab === "today" && <TodayPage onOpenLists={() => setTab("lists")} onOpenBoard={onOpenBoard} />}
        {tab === "calendar" && <CalendarPage />}
        {tab === "lists" && <ListsPage />}
        {tab === "wall" && <WallPage />}
        {tab === "reminders" && <RemindersPage />}
        {tab === "settings" && <SettingsPage onOpenBoard={onOpenBoard} />}
      </main>

      <button className="fab" onClick={() => setAdding("menu")} aria-label="Přidat">
        <Icon name="pridat" size={28} />
      </button>

      <nav className="bottombar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? "active" : ""} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} size={24} />
            {t.label}
          </button>
        ))}
      </nav>

      {adding === "menu" && (
        <Sheet title="Přidat" onClose={() => setAdding(null)}>
          <div className="add-options">
            {ADD_OPTIONS.map((o) => (
              <button key={o.id} onClick={() => setAdding(o.id)}>
                <Icon name={o.icon} size={24} />
                {o.label}
              </button>
            ))}
          </div>
        </Sheet>
      )}

      {option && (
        <Sheet title={option.title} onClose={() => setAdding(null)}>
          <option.Form onSaved={saved} />
        </Sheet>
      )}
    </div>
  );
}
