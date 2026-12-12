// Tabule na tabletu (sobota 12. 12. 2026 13:24, falešná data)
import { test, expect } from "@playwright/test";
import { preparePage } from "./setup.js";

test.beforeEach(async ({ page }) => {
  page.errors = await preparePage(page);
  await page.goto("/?board");
});

test.afterEach(async ({ page }) => {
  expect(page.errors).toEqual([]);
});

// Sloupec člena podle jména
const lane = (page, name) => page.getByRole("region", { name, exact: true });

test("hlavička: datum, hodiny, pozdrav a počasí", async ({ page }) => {
  await expect(page.getByText("sobota · 12. prosince")).toBeVisible();
  await expect(page.getByText("13:24", { exact: true })).toBeVisible();
  await expect(page.getByText("Dobré odpoledne, Novákovi")).toBeVisible();
  await expect(page.getByText("2°", { exact: true })).toBeVisible();
  await expect(page.getByText("Zataženo")).toBeVisible();
});

test("časová osa: dnešní události a odpočet", async ({ page }) => {
  const program = page.locator("section", { hasText: "Dnešní program" });
  await expect(program).toContainText("za 1 h 36 min hokej");
  await expect(program).toContainText("15:00 Hokej");
  await expect(program).toContainText("17:00 Vánoční trhy");
  await expect(program.getByText("teď")).toBeVisible();
});

test("sloupec pro každého člena s úkoly a kroužkem postupu", async ({ page }) => {
  for (const name of ["Roman", "Máma", "Táta", "Ema"]) await expect(lane(page, name)).toBeVisible();
  await expect(page.getByRole("region", { name: "Tabule" })).toHaveCount(0); // tablet nemá sloupec

  await expect(lane(page, "Roman")).toContainText("Vysát obývák");
  await expect(lane(page, "Roman").getByRole("img", { name: "Hotovo 0 z 2" })).toBeVisible();
  await expect(lane(page, "Ema").getByRole("img", { name: "Hotovo 1 z 2" })).toHaveText("1/2");
  await expect(lane(page, "Táta").getByRole("img", { name: "Hotovo 1 z 1" })).toHaveText("✓");
  await expect(lane(page, "Táta")).toContainText("Hotovo na dnes");
});

test("odškrtnutí úkolu posune kroužek postupu", async ({ page }) => {
  const roman = lane(page, "Roman");
  await roman.getByRole("button", { name: /Vysát obývák/ }).click();
  await expect(roman.getByRole("img", { name: "Hotovo 1 z 2" })).toHaveText("1/2");
  await roman.getByRole("button", { name: /Vynést tříděný odpad/ }).click();
  await expect(roman.getByRole("img", { name: "Hotovo 2 z 2" })).toHaveText("✓");
  await expect(roman).toContainText("Hotovo na dnes");
});

test("nesplněný úkol po termínu ukazuje „od včera“", async ({ page }) => {
  await expect(lane(page, "Ema").getByRole("button", { name: /Uklidit si pokoj/ })).toContainText("od včera");
});

test("nejbližší událost člena a body za týden", async ({ page }) => {
  await expect(lane(page, "Roman")).toContainText("15:00 Hokej – zápas");
  await expect(lane(page, "Máma")).toContainText("Zítra 14:00 Návštěva u babičky");
  await expect(lane(page, "Ema")).toContainText("Po 8:30 Zubař");
  await expect(lane(page, "Ema")).toContainText("6");
  await expect(lane(page, "Roman")).toContainText("Tento týden");
});

test("společné úkoly, vaření, nákup a vzkaz v pravém panelu", async ({ page }) => {
  const shared = page.locator(".box", { hasText: "Společné" });
  await expect(shared).toContainText("Zalít kytky");

  await expect(page.locator(".box", { hasText: "Dnes vaříme" })).toContainText("Svíčková s knedlíkem");

  const shopping = page.locator(".box", { hasText: "Nákup" });
  await expect(shopping).toContainText("7");
  await shopping.getByRole("button", { name: "Mléko" }).click();
  await expect(shopping).not.toContainText("Mléko");
  await expect(shopping).toContainText("6");

  const notes = page.getByRole("region", { name: "Vzkaz" });
  await expect(notes).toHaveCount(2); // vzkazy z posledního týdne
  await expect(notes.first()).toContainText("nabíječku");
  await expect(notes.first()).toContainText("Táta · dnes 8:12");
  await expect(notes.nth(1)).toContainText("Máma · včera 19:40");
});

test("spodní pruh: události na další dny", async ({ page }) => {
  const strip = page.locator("footer");
  await expect(strip).toContainText("Zítra");
  await expect(strip).toContainText("Pondělí");
  await expect(strip).toContainText("Zubař 8:30");
  await expect(strip).toContainText("Vánoční besídka");
});

test("úkoly s termínem v příštím týdnu jsou ve sloupci člena", async ({ page }) => {
  await expect(lane(page, "Táta")).toContainText(/Út\s*Koupit stromeček/);
  await expect(page.locator(".board")).not.toContainText("Přihláška na tábor"); // až za 20 dní
});

test("vlastní ikony místo emoji", async ({ page }) => {
  await expect(page.locator("svg use[href*='sprite.svg#i-']").first()).toBeAttached();
  const text = await page.locator(".board").innerText();
  const userText = text.replace("Kdo si vzal nabíječku z obýváku? 😅", ""); // vzkaz je text od uživatele
  expect(userText).not.toMatch(/\p{Extended_Pictographic}/u);
});

test("kalendář na tabletu: měsíc, filtr členů, týden a zpět na Den", async ({ page }) => {
  await page.getByRole("button", { name: "Kalendář" }).click();
  await expect(page.getByRole("heading", { name: "Prosinec 2026" })).toBeVisible();
  const day14 = page.getByRole("button", { name: /^pondělí 14. prosince 2026/ });
  await expect(day14).toContainText("Zubař");

  await page.getByRole("button", { name: "Ema", exact: true }).click(); // skrýt Emu
  await expect(day14).not.toContainText("Zubař");
  await expect(day14).toContainText("Porada");

  await page.getByRole("button", { name: /^pátek 18. prosince 2026/ }).click();
  const panel = page.getByRole("complementary", { name: "Vybraný den" });
  await expect(panel).toContainText("Táta má narozeniny");
  await expect(panel).toContainText("45 let");

  await page.getByRole("button", { name: "Přidat událost s nálepkou hokej" }).click();
  await expect(page.getByRole("dialog", { name: "Nová událost" }).getByRole("radio", { name: "Hokej" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Zavřít" }).click();

  await page.getByRole("tab", { name: "Týden" }).click();
  await expect(page.getByRole("heading", { name: "7.–13. prosince 2026" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^sobota 12. prosince 2026/ })).toContainText("15:00 Hokej – zápas");

  await page.getByRole("tab", { name: "Den", exact: true }).click();
  await expect(page.getByText("13:24", { exact: true })).toBeVisible();
});

test("střídání: měsíc se sám střídá s hlavní obrazovkou", async ({ page }) => {
  await page.getByRole("button", { name: "Kalendář" }).click();
  await page.getByRole("button", { name: "Střídat" }).click();
  await page.clock.runFor(61 * 1000);
  await expect(page.getByText("Dobré odpoledne, Novákovi")).toBeVisible();
  await page.clock.runFor(60 * 1000);
  await expect(page.getByRole("heading", { name: "Prosinec 2026" })).toBeVisible();
});

test("na tabuli jsou všechny seznamy, ve kterých něco je", async ({ page }) => {
  await expect(page.getByRole("region", { name: "Nákup" })).toContainText("Mléko");
  const home = page.getByRole("region", { name: "Domácnost" });
  await expect(home).toContainText("Vyměnit žárovku v koupelně");
  await home.getByRole("button", { name: "Vyměnit žárovku v koupelně" }).click();
  await expect(home).toHaveCount(0); // prázdný (jiný než nákup) se schová
});

test.describe("noční režim", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-12T23:10:00+01:00"));
    await page.reload();
  });

  test("po 22. hodině přepne na tmavé barvy", async ({ page }) => {
    await expect(page.getByText("23:10", { exact: true })).toBeVisible();
    await expect(page.getByText("Dobrý večer, Novákovi")).toBeVisible();
    await expect(page.locator(".board")).toHaveClass(/night/);
    await expect(page.locator(".board")).toHaveCSS("background-color", "rgb(28, 25, 22)", { timeout: 5000 });
  });
});

test("z kalendáře zpět tlačítkem Tabule i samo po 3 minutách bez dotyku", async ({ page }) => {
  await page.getByRole("button", { name: "Kalendář" }).click();
  await page.getByRole("button", { name: "Tabule" }).click();
  await expect(page.getByText("Dobré odpoledne, Novákovi")).toBeVisible();

  await page.getByRole("button", { name: "Kalendář" }).click();
  await expect(page.getByRole("heading", { name: "Prosinec 2026" })).toBeVisible();
  await page.clock.runFor(3 * 60 * 1000 + 1000);
  await expect(page.getByText("Dobré odpoledne, Novákovi")).toBeVisible();
});
