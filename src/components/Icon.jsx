// Vlastní ikona ze sady public/icons/sprite.svg
// <Icon name="kalendar" size={24} /> – barvu bere z okolního textu (currentColor)
export default function Icon({ name, size = 20, className = "", style }) {
  return (
    <svg className={"icon " + className} width={size} height={size} style={style} aria-hidden="true">
      <use href={import.meta.env.BASE_URL + "icons/sprite.svg#i-" + name} />
    </svg>
  );
}
