// Sdílené informace o rodině pro celou aplikaci (kdo jsem já, kdo jsou ostatní)
import { createContext, useContext } from "react";

export const FamilyContext = createContext(null);

export function useFamily() {
  return useContext(FamilyContext);
}

// Barvy, ze kterých si člen vybírá (modrá, růžová, zelená, oranžová, fialová, tyrkysová, cihlová, olivová).
// Světlé pozadí sloupce se počítá v CSS: color-mix(... var(--c) 14%, var(--paper))
export const COLORS = ["#3E7CB1", "#C8577A", "#4C8B5A", "#E08A2E", "#7A62B8", "#2E9C95", "#B5443A", "#8A7A3C"];

// Barva pro události celé rodiny
export const FAMILY_COLOR = "#9B7E5C";
