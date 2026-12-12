// Počasí z Open-Meteo (zdarma, bez klíče)

const LAT = import.meta.env.VITE_WEATHER_LAT || "50.31";
const LON = import.meta.env.VITE_WEATHER_LON || "12.94";
export const PLACE = import.meta.env.VITE_WEATHER_PLACE || "";

export async function loadWeather() {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}` +
    "&current=temperature_2m,weather_code" +
    "&daily=temperature_2m_max,temperature_2m_min,weather_code" +
    "&timezone=auto&forecast_days=3";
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

// Kód počasí (WMO) -> ikona a popis
export function describeWeather(code) {
  if (code === 0) return { icon: "☀️", text: "Jasno" };
  if (code <= 2) return { icon: "🌤️", text: "Polojasno" };
  if (code === 3) return { icon: "☁️", text: "Zataženo" };
  if (code <= 48) return { icon: "🌫️", text: "Mlha" };
  if (code <= 57) return { icon: "🌦️", text: "Mrholení" };
  if (code <= 67) return { icon: "🌧️", text: "Déšť" };
  if (code <= 77) return { icon: "❄️", text: "Sníh" };
  if (code <= 82) return { icon: "🌧️", text: "Přeháňky" };
  if (code <= 86) return { icon: "🌨️", text: "Sněhové přeháňky" };
  return { icon: "⛈️", text: "Bouřka" };
}
