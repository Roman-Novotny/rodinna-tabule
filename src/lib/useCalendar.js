// Hook: události na několik dní dopředu.
// Spojí naše události (živě z databáze) a Google Kalendáře (každých 10 minut).
import { useEffect, useState } from "react";
import * as api from "../api.js";
import { useLive } from "./useLive.js";
import { addDays, fromDay } from "./dates.js";
import { fromDbEvent, groupByDay } from "./events.js";

export function useCalendar(startDay, dayCount) {
  const from = fromDay(startDay);
  const to = fromDay(addDays(startDay, dayCount));

  const [ownEvents, reloadOwn] = useLive(() => api.getEvents(from, to), ["events"], [startDay, dayCount]);
  const [googleEvents, setGoogleEvents] = useState([]);
  const [googleError, setGoogleError] = useState("");

  useEffect(() => {
    let active = true;
    function load() {
      api.getCalendarEvents(from, to)
        .then((events) => {
          if (!active) return;
          setGoogleEvents(events);
          setGoogleError("");
        })
        .catch((error) => active && setGoogleError(error.message));
    }
    load();
    const timer = setInterval(load, 10 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDay, dayCount]);

  const allEvents = [...(ownEvents || []).map(fromDbEvent), ...googleEvents];

  return {
    loaded: ownEvents !== null,
    days: groupByDay(allEvents, startDay, dayCount),
    googleError,
    reloadOwn,
  };
}
