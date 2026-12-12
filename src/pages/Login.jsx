// Přihlášení a registrace e-mailem a heslem
import { useState } from "react";
import { supabase } from "../supabase.js";

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    const { data, error } = isRegister
      ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.href } })
      : await supabase.auth.signInWithPassword({ email, password });

    if (error) setMessage(translateError(error.message));
    else if (isRegister && !data.session) setMessage("Hotovo! Potvrď registraci odkazem v e-mailu a pak se přihlas.");
    setBusy(false);
  }

  return (
    <div className="center-page">
      <form className="card auth" onSubmit={handleSubmit}>
        <img className="logo" src={import.meta.env.BASE_URL + "icon.svg"} alt="" />
        <h1>Rodinná tabule</h1>
        <input type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input
          type="password"
          placeholder="Heslo (aspoň 6 znaků)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />
        <button className="primary" disabled={busy}>{isRegister ? "Vytvořit účet" : "Přihlásit"}</button>
        {message && <p className="note">{message}</p>}
        <button type="button" className="link" onClick={() => setIsRegister(!isRegister)}>
          {isRegister ? "Už mám účet – přihlásit" : "Nemám účet – registrovat"}
        </button>
      </form>
    </div>
  );
}

function translateError(text) {
  if (text.includes("Invalid login")) return "Špatný e-mail nebo heslo.";
  if (text.includes("already registered")) return "Tento e-mail už je registrovaný.";
  return text;
}
