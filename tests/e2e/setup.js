// Společná příprava: pevný čas (sobota 12. 12. 2026 13:24) a falešné počasí
export async function preparePage(page) {
  await page.clock.install({ time: new Date("2026-12-12T13:24:00+01:00") });
  await page.route("**/api.open-meteo.com/**", (route) =>
    route.fulfill({
      json: {
        current: { temperature_2m: 1.6, weather_code: 3 },
        daily: {
          time: ["2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15"],
          temperature_2m_max: [3.8, 3.2, 1.1, 4.2],
          temperature_2m_min: [-1.2, -3.4, -4.1, -0.5],
          weather_code: [3, 71, 0, 2],
        },
      },
    })
  );
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}
