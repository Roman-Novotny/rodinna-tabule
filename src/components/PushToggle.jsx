// Tlačítko pro zapnutí / vypnutí notifikací na tomto zařízení
import { useEffect, useState } from "react";
import Icon from "./Icon.jsx";
import { enablePush, disablePush, isPushEnabled, isPushSupported } from "../lib/push.js";

export default function PushToggle() {
  const [enabled, setEnabled] = useState(null);
  const [error, setError] = useState("");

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
      {error && <p className="note error">{error}</p>}
    </div>
  );
}
