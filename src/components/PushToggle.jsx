// Tlačítko pro zapnutí / vypnutí notifikací na tomto zařízení
import { useEffect, useState } from "react";
import Icon from "./Icon.jsx";
import * as api from "../api.js";
import { enablePush, disablePush, isPushEnabled, isPushSupported, localTest } from "../lib/push.js";

export default function PushToggle() {
  const [enabled, setEnabled] = useState(null);
  const [error, setError] = useState("");
  const [testSent, setTestSent] = useState(false);
  const [diagnosis, setDiagnosis] = useState(null);

  useEffect(() => {
    isPushEnabled().then(setEnabled).catch(() => setEnabled(false));
  }, []);

  async function toggle() {
    setError("");
    try {
      if (enabled) await disablePush();
      else await enablePush();
      setEnabled(!enabled);
    } catch (err) {
      setError(err.message);
    }
  }

  if (enabled === null) return null;

  return (
    <div className="push-toggle">
      <p><Icon name="pripominky" size={18} /> {enabled ? "Notifikace jsou na tomto zařízení zapnuté." : "Notifikace jsou vypnuté."}</p>
      {!isPushSupported() && <p className="note">Na iPhonu fungují jen po přidání apky na plochu.</p>}
      <button className={enabled ? "" : "primary"} onClick={toggle}>
        {enabled ? "Vypnout notifikace" : "Zapnout notifikace"}
      </button>
      {enabled && (
        <button
          className="test-push"
          onClick={() => api.sendTestNotification().then(() => setTestSent(true)).catch((err) => setError(err.message))}
        >
          Poslat zkušební upozornění
        </button>
      )}
      {enabled && (
        <button className="test-push" onClick={() => localTest().then(setDiagnosis).catch((err) => setDiagnosis([err.message]))}>
          Vyzkoušet oznámení v telefonu
        </button>
      )}
      {diagnosis && (
        <ul className="diagnosis">
          {diagnosis.map((line) => <li key={line}>{line}</li>)}
        </ul>
      )}
      {testSent && (
        <p className="note">
          Do minuty by mělo přijít upozornění. Když nepřijde, zkontroluj v nastavení telefonu, že má prohlížeč
          (nebo aplikace na ploše) povolená oznámení a že není zapnutý režim Nerušit.
        </p>
      )}
      {error && <p className="note error">{error}</p>}
    </div>
  );
}
