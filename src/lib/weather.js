// Počasí z Open-Meteo (zdarma, bez klíče)

const env = import.meta.env || {}; // v Node testech import.meta.env není
const LAT = env.VITE_WEATHER_LAT || "50.31";
const LON = env.VITE_WEATHER_LON || "12.94";
export const PLACE = env.VITE_WEATHER_PLACE || "";

export async function loadWeather() {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}` +
    "&current=temperature_2m,weather_code" +
    "&daily=temperature_2m_max,temperature_2m_min,weather_code" +
    "&timezone=auto&forecast_days=4";
  const res = await fetch(url);
  const data = await res.json();

  return {
    temperature: Math.round(data.current.temperature_2m),
    code: data.current.weather_code,
    days: data.daily.time.map((day, i) => ({
      day,
      max: Math.round(data.daily.temperature_2m_max[i]),
      min: Math.round(data.daily.temperature_2m_min[i]),
      code: data.daily.weather_code[i],
    })),
  };
}

// Kód počasí (WMO) -> název ikony (public/icons), popis a barevný podklad karty
// sky: "jasno" | "zatazeno" | "dest" | "snih" (barevný přechod v styles.css)
export function describeWeather(code) {
  if (code === 0) return { icon: "slunce", text: "Jasno", sky: "jasno" };
  if (code <= 2) return { icon: "polojasno", text: "Polojasno", sky: "jasno" };
  if (code === 3) return { icon: "oblacno", text: "Zataženo", sky: "zatazeno" };
  if (code <= 48) return { icon: "mlha", text: "Mlha", sky: "zatazeno" };
  if (code <= 57) return { icon: "dest", text: "Mrholení", sky: "dest" };
  if (code <= 67) return { icon: "dest", text: "Déšť", sky: "dest" };
  if (code <= 77) return { icon: "snih", text: "Sníh", sky: "snih" };
  if (code <= 82) return { icon: "dest", text: "Přeháňky", sky: "dest" };
  if (code <= 86) return { icon: "snih", text: "Sněhové přeháňky", sky: "snih" };
  return { icon: "bourka", text: "Bouřka", sky: "dest" };
}
