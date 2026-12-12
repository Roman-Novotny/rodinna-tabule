// Hook: načte data a automaticky je obnoví, když se v databázi
// změní některá ze sledovaných tabulek (Supabase Realtime).
import { useEffect, useRef, useState } from "react";
import { supabase } from "../supabase.js";

let channelCounter = 0;

export function useLive(load, tables, deps = []) {
  const [data, setData] = useState(null);
  const reloadRef = useRef(() => {});

  useEffect(() => {
    let active = true;

    function reload() {
      load()
        .then((result) => active && setData(result))
        .catch((error) => console.error("Načtení selhalo:", error));
    }
    reloadRef.current = reload;
    reload();

    // Živé změny z databáze
    const channel = supabase.channel("live-" + channelCounter++);
    for (const table of tables) {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, reload);
    }
    channel.subscribe();

    // Pojistka: po probuzení zařízení a každých 5 minut načíst znovu
    const onVisible = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", onVisible);
    const timer = setInterval(reload, 5 * 60 * 1000);

    return () => {
      active = false;
      supabase.removeChannel(channel);
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return [data, () => reloadRef.current()];
}
