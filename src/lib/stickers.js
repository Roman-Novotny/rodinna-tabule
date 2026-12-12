// Kreslené nálepky do kalendáře (public/nalepky/*.svg, seznam v nalepky.json)
// a jejich automatické přiřazení podle názvu události.
import STICKERS from "./nalepky.json" with { type: "json" };

export { STICKERS };

// Nejčastější nálepky pro rychlý výběr ve formuláři
export const POPULAR = ["auto", "doktor", "kadernictvi", "narozeniny", "hokej", "navsteva", "zubar", "vecere"];

// Malá písmena bez diakritiky: "Zubař" -> "zubar"
export function normalize(text) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// Klíčová slova připravená předem: [{ id, word }]
const WORDS = STICKERS.flatMap((s) => s.slova.map((w) => ({ id: s.id, word: normalize(w) })));

// Nálepka podle názvu: vyhrává nejdelší nalezené slovo ("Oběd u babičky" -> "u babičky" = návštěva),
// při stejné délce to, které je v názvu dřív ("Hokej – zápas" -> hokej).
// Krátká slova (do 3 písmen, např. "stk", "let") musí stát samostatně.
// Nic nesedí -> null (ukáže se jen tečka v barvě člena).
export function pickSticker(title) {
  if (!title) return null;
  const text = normalize(title);
  let best = null;

  for (const { id, word } of WORDS) {
    const index = word.length <= 3 ? wholeWordIndex(text, word) : text.indexOf(word);
    if (index < 0) continue;
    if (!best || word.length > best.length || (word.length === best.length && index < best.index)) {
      best = { id, length: word.length, index };
    }
  }
  return best ? best.id : null;
}

function wholeWordIndex(text, word) {
  const match = new RegExp(`(^|[^a-z0-9])${word}($|[^a-z0-9])`).exec(text);
  return match ? match.index + match[1].length : -1;
}

// Nálepka události: ručně vybraná, jinak automaticky podle názvu
export function stickerFor(event) {
  return event.sticker || pickSticker(event.title);
}

// Informace o nálepce (název, barva podkladu)
export function stickerInfo(id) {
  return STICKERS.find((s) => s.id === id) || null;
}
