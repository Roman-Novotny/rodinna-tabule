// Po první registraci: založit novou rodinu, nebo se připojit kódem
import { useState } from "react";
import * as api from "../api.js";
import { supabase } from "../supabase.js";
import { ColorPicker } from "../components/ui.jsx";
import { COLORS } from "../family.jsx";

export default function Setup({ onDone }) {
  const [mode, setMode] = useState("join"); // "join" | "create"
  const [name, setName] = useState("");
  const [color, setColor] = useState(COLORS[5]);
  const [familyName, setFamilyName] = useState("");
  const [code, setCode] = useState("");
  const [isBoard, setIsBoard] = useState(false);
  const [error, setError] = useState("");

  const boardAccount = mode === "join" && isBoard;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      if (mode === "create") await api.createFamily(familyName, name, color);
      else await api.joinFamily(code, boardAccount ? "Tabule" : name, color, boardAccount);
      onDone();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="center-page">
      <form className="card auth" onSubmit={handleSubmit}>
        <h1>Vítej! 👋</h1>

        <div className="tabs">
          <button type="button" className={mode === "join" ? "active" : ""} onClick={() => setMode("join")}>
            Připojit se k rodině
          </button>
          <button type="button" className={mode === "create" ? "active" : ""} onClick={() => setMode("create")}>
            Založit rodinu
          </button>
        </div>

        {mode === "create" && (
          <input placeholder="Název rodiny (např. Novákovi)" value={familyName} onChange={(e) => setFamilyName(e.target.value)} required />
        )}

        {mode === "join" && (
          <>
            <input placeholder="Kód rodiny (6 znaků)" value={code} onChange={(e) => setCode(e.target.value)} required />
            <label className="check">
              <input type="checkbox" checked={isBoard} onChange={(e) => setIsBoard(e.target.checked)} />
              Tohle zařízení je tabule na zdi (tablet)
            </label>
          </>
        )}

        {!boardAccount && (
          <>
            <input placeholder="Tvoje jméno" value={name} onChange={(e) => setName(e.target.value)} required />
            <p className="label">Tvoje barva</p>
            <ColorPicker value={color} onChange={setColor} />
          </>
        )}

        <button className="primary">Pokračovat</button>
        {error && <p className="note error">{error}</p>}
        <button type="button" className="link" onClick={() => supabase.auth.signOut()}>Odhlásit</button>
      </form>
    </div>
  );
}
