// Notifikace na tomto zařízení: zapnout / vypnout, zkouška v telefonu a ze serveru
import { useEffect, useState } from "react";
import Icon from "./Icon.jsx";
import * as api from "../api.js";
import { enablePush, disablePush, isPushEnabled, isPushSupported, localTest, syncPush } from "../lib/push.js";

export default function PushToggle() {
  const [enabled, setEnabled] = useState(null);
  const [error, setError] = useState("");
  const [testSent, setTestSent] = useState(false);
  const [diagnosis, setDiagnosis] = useState(null);
  const [busy, setBusy] = useState(false);

  // Nejdřív odběr zkontrolovat a obnovit, teprve pak ukázat stav (jinak by chvíli lhal „vypnuté“)
  useEffect(() => {
    syncPush()
      .catch(() => {})
      .then(isPushEnabled)
      .then(setEnabled)
      .catch(() => setEnabled(false));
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

  async function runLocalTest() {
    setBusy(true);
    setDiagnosis(await localTest().catch((err) => ["✗ " + err.message]));
    setBusy(false);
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
        <div className="push-tests">
          <button onClick={runLocalTest} disabled={busy}>{busy ? "Zkouším…" : "1. Vyzkoušet oznámení v telefonu"}</button>
          <button onClick={() => api.sendTestNotification().then(() => setTestSent(true)).catch((err) => setError(err.message))}>
            2. Poslat zkušební upozornění ze serveru
          </button>
        </div>
      )}

      {diagnosis && (
        <ul className="diagnosis" aria-label="Výsledek zkoušky">
          {diagnosis.map((line) => <li key={line}>{line}</li>)}
        </ul>
      )}
      {testSent && (
        <p className="note">
          Do minuty by mělo přijít upozornění ze serveru. Když přijde zkouška 1, ale tahle ne, napiš mi.
        </p>
      )}
      {error && <p className="note error">{error}</p>}
    </div>
  );
}
