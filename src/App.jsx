// Hlavní rozcestník aplikace:
// nepřihlášen -> Login, bez rodiny -> Setup, tablet -> Board, mobil -> MobileApp
import { useEffect, useState } from "react";
import { supabase, isConfigured } from "./supabase.js";
import * as api from "./api.js";
import { FamilyContext } from "./family.jsx";
import { useLive } from "./lib/useLive.js";
import { ConfirmProvider } from "./components/ui.jsx";
import Login from "./pages/Login.jsx";
import Setup from "./pages/Setup.jsx";
import Board from "./pages/Board.jsx";
import MobileApp from "./pages/MobileApp.jsx";

export default function App() {
  if (!isConfigured) {
    return <div className="loading">Chybí nastavení Supabase (VITE_SUPABASE_URL a VITE_SUPABASE_ANON_KEY).</div>;
  }
  return <AuthGate />;
}

function AuthGate() {
  const [session, setSession] = useState(undefined); // undefined = ještě nevíme
  const [me, setMe] = useState(undefined);

  // Sledování přihlášení
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => setSession(newSession));
    return () => data.subscription.unsubscribe();
  }, []);

  // Načtení mého profilu v rodině
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) {
      setMe(null);
      return;
    }
    setMe(undefined);
    api.getMember(userId).then(setMe).catch(() => setMe(null));
  }, [userId]);

  if (session === undefined || (session && me === undefined)) return <div className="loading">Načítám…</div>;
  if (!session) return <Login />;
  if (!me) return <Setup onDone={() => api.getMember(userId).then(setMe)} />;
  return <FamilyApp me={me} />;
}

function FamilyApp({ me }) {
  const [boardMode, setBoardMode] = useState(me.is_board || localStorage.getItem("boardMode") === "1");
  const [allMembers] = useLive(api.getMembers, ["members"]);
  const [family] = useLive(api.getFamily, []);

  if (!allMembers || !family) return <div className="loading">Načítám…</div>;

  const context = {
    me: allMembers.find((m) => m.id === me.id) || me,
    members: allMembers.filter((m) => !m.is_board), // jen lidé, bez tabletu
    family,
    findMember: (id) => allMembers.find((m) => m.id === id),
  };

  function switchBoard(on) {
    localStorage.setItem("boardMode", on ? "1" : "0");
    setBoardMode(on);
  }

  return (
    <FamilyContext.Provider value={context}>
      <ConfirmProvider>
        {boardMode ? (
          <Board onExit={me.is_board ? null : () => switchBoard(false)} />
        ) : (
          <MobileApp onOpenBoard={() => switchBoard(true)} />
        )}
      </ConfirmProvider>
    </FamilyContext.Provider>
  );
}
