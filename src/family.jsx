// Sdílené informace o rodině pro celou aplikaci (kdo jsem já, kdo jsou ostatní)
import { createContext, useContext } from "react";

export const FamilyContext = createContext(null);

export function useFamily() {
  return useContext(FamilyContext);
}

// Barvy, ze kterých si člen vybírá
export const COLORS = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#14b8a6", "#3b82f6", "#8b5cf6", "#ec4899"];
