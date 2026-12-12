// Jedna událost v kalendáři (proužek v barvě člena, nálepka podle názvu)
import { formatTime } from "../lib/dates.js";
import { FAMILY_COLOR } from "../family.jsx";
import { stickerFor } from "../lib/stickers.js";
import { Avatar, DeleteButton } from "./ui.jsx";
import Sticker from "./Sticker.jsx";

export default function EventItem({ event, member, onDelete }) {
  return (
    <div className="event" style={{ "--c": member ? member.color : FAMILY_COLOR }}>
      <span className="event-time">{event.allDay ? "celý den" : formatTime(event.start)}</span>
      <Sticker id={stickerFor(event)} size={22} />
      <span className="grow">{event.title}</span>
      <Avatar member={member} size={22} />
      {onDelete && <DeleteButton label={`Smazat ${event.title}`} onClick={onDelete} />}
    </div>
  );
}
