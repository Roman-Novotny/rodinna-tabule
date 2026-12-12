// Mobilní aplikace: obrazovky přepínané spodní lištou
import { useState } from "react";
import { useFamily } from "../family.jsx";
import { Avatar } from "../components/ui.jsx";
import TodayPage from "./TodayPage.jsx";
import CalendarPage from "./CalendarPage.jsx";
import ListsPage from "./ListsPage.jsx";
import WallPage from "./WallPage.jsx";
import RemindersPage from "./RemindersPage.jsx";
import SettingsPage from "./SettingsPage.jsx";
import Board from "./Board.jsx";

const TABS = [
  { id: "overview", icon: "🏠", label: "Přehled" },
  { id: "today", icon: "✅", label: "Úkoly" },
  { id: "calendar", icon: "📅", label: "Kalendář" },
  { id: "lists", icon: "🛒", label: "Seznamy" },
  { id: "wall", icon: "📌", label: "Nástěnka" },
  { id: "reminders", icon: "🔔", label: "Připomínky" },
];

export default function MobileApp({ onOpenBoard }) {
  const { me, family } = useFamily();
  const [tab, setTab] = useState("overview");

  return (
    <div className="mobile">
      <header className="topbar">
        <div>
          <small>{family.name}</small>
          <h1>Ahoj, {me.name}</h1>
        </div>
        <button className="icon-button" onClick={() => setTab("settings")} aria-label="Nastavení">
          <Avatar member={me} size={36} />
        </button>
      </header>

      <main className="content">
        {tab === "overview" && <Board embedded />}
        {tab === "today" && <TodayPage />}
        {tab === "calendar" && <CalendarPage />}
        {tab === "lists" && <ListsPage />}
        {tab === "wall" && <WallPage />}
        {tab === "reminders" && <RemindersPage />}
        {tab === "settings" && <SettingsPage onOpenBoard={onOpenBoard} />}
      </main>

      <nav className="bottombar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? "active" : ""} onClick={() => setTab(t.id)}>
            <span>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
