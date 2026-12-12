// Malé znovupoužitelné komponenty
import { createContext, useCallback, useContext, useState } from "react";
import { COLORS } from "../family.jsx";
import Icon from "./Icon.jsx";

// Barevné kolečko s iniciálou člena (bez člena = celá rodina)
export function Avatar({ member, size = 28 }) {
  if (!member) {
    return (
      <span className="avatar avatar-all" style={{ width: size, height: size }}>
        <Icon name="rodina" size={size * 0.62} />
      </span>
    );
  }
  return (
    <span className="avatar" style={{ background: member.color, width: size, height: size, fontSize: size * 0.45 }}>
      {member.name.charAt(0).toUpperCase()}
    </span>
  );
}

// Kroužek postupu "hotové / všechny" (✓ když je hotovo)
export function Ring({ done, total, size = 42, stroke = 5, color, track = "#fff", className = "" }) {
  const radius = (size - stroke) / 2 - 1;
  const length = 2 * Math.PI * radius;
  const finished = total > 0 && done >= total;
  const part = total > 0 ? done / total : 0;

  return (
    <div className={"ring " + className} style={{ width: size, height: size }} role="img" aria-label={`Hotovo ${done} z ${total}`}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={length} strokeDashoffset={length * (1 - part)}
          opacity={part === 0 ? 0 : 1}
        />
      </svg>
      <b>{finished ? "✓" : `${done}/${total}`}</b>
    </div>
  );
}

// Úkol jako karta: celá karta je tlačítko pro odškrtnutí.
// "note" = malý text pod názvem (opakování, "od včera" …), "late" ho obarví červeně.
// "onMenu" = vpravo tlačítko ⋯ (upravit / smazat), jen když na to má člověk právo.
export function TaskCard({ task, onToggle, color, note, late = false, side, onMenu }) {
  const card = (
    <button
      className={"task-card" + (task.done ? " done" : "")}
      style={{ "--c": color }}
      onClick={() => onToggle(task)}
    >
      <span className="checkbox">{task.done && <CheckMark />}</span>
      <span className="grow">
        <span className="task-title">{task.title}</span>
        {note && <small className={late ? "late" : ""}>{note}</small>}
      </span>
      {task.points > 0 && <span className="points">+{task.points}</span>}
      {side}
    </button>
  );
  if (!onMenu) return card;

  return (
    <div className="task-wrap">
      {card}
      <button className="task-menu" onClick={() => onMenu(task)} aria-label={`Možnosti úkolu ${task.title}`}>⋯</button>
    </div>
  );
}

// Fajfka do zaškrtnutého políčka
export function CheckMark() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

// Nadpis sekce verzálkami, vpravo volitelný odkaz ("Všechny ›")
export function SectionTitle({ children, action, onAction }) {
  return (
    <h3 className="section-title">
      <span>{children}</span>
      {action && (
        <button className="link" onClick={onAction}>
          {action} <Icon name="sipka" size={14} />
        </button>
      )}
    </h3>
  );
}

// Spodní panel (bottom sheet) s formulářem
export function Sheet({ title, onClose, children }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Zavřít">
            <Icon name="smazat" size={22} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Tlačítko pro smazání (křížek)
export function DeleteButton({ onClick, label = "Smazat" }) {
  return (
    <button className="delete" onClick={onClick} aria-label={label}>
      <Icon name="smazat" size={18} />
    </button>
  );
}

export function ColorPicker({ value, onChange }) {
  return (
    <div className="colors">
      {COLORS.map((color) => (
        <button
          key={color}
          type="button"
          className={"color" + (color === value ? " selected" : "")}
          style={{ background: color }}
          onClick={() => onChange(color)}
          aria-label={color}
        />
      ))}
    </div>
  );
}

// Výběr člena rodiny (null = celá rodina / kdokoliv)
export function MemberSelect({ members, value, onChange, emptyLabel }) {
  return (
    <select value={value || ""} onChange={(e) => onChange(e.target.value || null)}>
      <option value="">{emptyLabel}</option>
      {members.map((m) => (
        <option key={m.id} value={m.id}>{m.name}</option>
      ))}
    </select>
  );
}

export function Card({ title, action, children, className = "" }) {
  return (
    <section className={"card " + className}>
      {(title || action) && (
        <div className="card-head">
          <h2>{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ children }) {
  return <p className="empty">{children}</p>;
}

// ---------------------------------------------------------------------
// Potvrzení před smazáním: const confirm = useConfirm();
//   if (await confirm("Smazat úkol „Vynést koš“?")) …
// ---------------------------------------------------------------------
const ConfirmContext = createContext(async () => true);

export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null); // { message, confirmLabel, resolve }

  const ask = useCallback(
    (message, confirmLabel = "Smazat") => new Promise((resolve) => setRequest({ message, confirmLabel, resolve })),
    []
  );

  function answer(yes) {
    request.resolve(yes);
    setRequest(null);
  }

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      {request && (
        <Sheet title="Opravdu?" onClose={() => answer(false)}>
          <p className="confirm-text">{request.message}</p>
          <div className="form-row">
            <button onClick={() => answer(false)}>Zrušit</button>
            <button className="primary danger" onClick={() => answer(true)}>{request.confirmLabel}</button>
          </div>
        </Sheet>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  return useContext(ConfirmContext);
}
