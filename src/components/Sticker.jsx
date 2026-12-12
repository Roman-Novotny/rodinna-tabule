// Kreslená nálepka z public/nalepky (např. <Sticker id="zubar" size={20} />)
import { stickerInfo } from "../lib/stickers.js";

export default function Sticker({ id, size = 20, className = "" }) {
  if (!id) return null;
  return (
    <img
      className={"sticker " + className}
      src={import.meta.env.BASE_URL + "nalepky/" + id + ".svg"}
      width={size}
      height={size}
      alt=""
      draggable="false"
    />
  );
}

// Velká nálepka v barevném kruhu (podklad z nalepky.json)
export function StickerBadge({ id, size = 56 }) {
  const info = stickerInfo(id);
  return (
    <span className="sticker-badge" style={{ width: size, height: size, background: info?.podklad || "var(--paper)" }}>
      <Sticker id={id} size={size * 0.68} />
    </span>
  );
}
