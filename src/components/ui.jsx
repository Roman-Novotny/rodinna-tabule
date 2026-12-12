// Malé znovupoužitelné komponenty
import { COLORS } from "../family.jsx";

// Barevné kolečko s iniciálou člena
export function Avatar({ member, size = 28 }) {
  if (!member) return <span className="avatar avatar-all" style={{ width: size, height: size }}>👪</span>;
  return (
    <span className="avatar" style={{ background: member.color, width: size, height: size, fontSize: size * 0.5 }}>
      {member.name.charAt(0).toUpperCase()}
    </span>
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

export function Card({ title, action, children }) {
  return (
    <section className="card">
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
