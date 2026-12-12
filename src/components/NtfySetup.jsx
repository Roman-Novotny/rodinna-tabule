// Upozornění přes aplikaci ntfy: vlastní tajný kanál, do kterého server posílá
// stejná upozornění jako push (úkoly, události, připomínky).
import { useState } from "react";
import * as api from "../api.js";
import { useLive } from "../lib/useLive.js";
import { useConfirm } from "./ui.jsx";

const PLAY_STORE = "https://play.google.com/store/apps/details?id=io.heckel.ntfy";
const APP_STORE = "https://apps.apple.com/app/ntfy/id1625396347";

// Náhodný tajný název kanálu, např. "rodinna-tabule-k3j9…"
function newTopic() {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789";
  const random = crypto.getRandomValues(new Uint8Array(24));
  return "rodinna-tabule-" + Array.from(random, (n) => chars[n % chars.length]).join("");
}

export default function NtfySetup() {
  const [data, reload] = useLive(async () => ({ row: await api.getNtfyTopic() }), []);
  const [message, setMessage] = useState("");
  const confirm = useConfirm();

  if (!data) return null;
  const topic = data.row?.topic;

  async function turnOn() {
    await api.setNtfyTopic(newTopic());
    reload();
  }

  async function turnOff() {
    if (!(await confirm("Vypnout upozornění přes ntfy? V aplikaci ntfy pak kanál můžeš smazat.", "Vypnout"))) return;
    await api.deleteNtfyTopic();
    reload();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(topic);
      setMessage("Název kanálu je zkopírovaný.");
    } catch {
      setMessage("Kopírování nešlo, přepiš název ručně.");
    }
  }

  async function test() {
    await api.sendTestNotification();
    setMessage("Do minuty by mělo přijít zkušební upozornění.");
  }

  if (!topic) {
    return (
      <div className="ntfy" aria-label="Upozornění přes ntfy">
        <p className="note">
          Když upozornění z prohlížeče nechodí, použij aplikaci <b>ntfy</b> (zdarma, bez registrace) – na Androidu chodí spolehlivě.
        </p>
        <button className="primary" onClick={turnOn}>Zapnout upozornění přes ntfy</button>
      </div>
    );
  }

  return (
    <div className="ntfy" aria-label="Upozornění přes ntfy">
      <p className="ntfy-on">Upozornění přes ntfy jsou zapnutá.</p>
      <ol className="ntfy-steps">
        <li>
          Nainstaluj aplikaci ntfy: <a href={PLAY_STORE} target="_blank" rel="noreferrer">Google Play</a> ·{" "}
          <a href={APP_STORE} target="_blank" rel="noreferrer">App Store</a>
        </li>
        <li>
          <a className="button primary" href={`ntfy://ntfy.sh/${topic}`}>Přihlásit odběr v ntfy</a>
          <small>Když tlačítko nefunguje: v ntfy klepni na <b>+</b> a zadej tenhle kanál:</small>
          <code className="ntfy-topic">{topic}</code>
          <button className="link" onClick={copy}>Zkopírovat</button>
        </li>
        <li>
          <button onClick={test}>Poslat zkušební upozornění</button>
        </li>
      </ol>
      {message && <p className="note">{message}</p>}
      <button className="link danger" onClick={turnOff}>Vypnout ntfy</button>
    </div>
  );
}
