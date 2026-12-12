// Mobilní aplikace
import { test, expect } from "@playwright/test";
import { preparePage } from "./setup.js";

test.beforeEach(async ({ page }) => {
  page.errors = await preparePage(page);
  await page.goto("/");
});

test.afterEach(async ({ page }) => {
  expect(page.errors).toEqual([]);
});

const openTab = (page, name) => page.locator(".bottombar").getByRole("button", { name: new RegExp(name) }).click();

test("po spuštění ukáže přehled (dashboard)", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Ahoj, Roman" })).toBeVisible();
  await expect(page.locator(".bottombar button.active")).toContainText("Přehled");
  const overview = page.locator(".board.embedded");
  await expect(overview.locator(".board-date")).toContainText("12. prosince");
  await expect(overview.locator(".weather-temp")).toHaveText("2°");
  await expect(overview.locator(".clock")).toHaveCount(0); // hodiny má mobil sám
  await expect(overview.locator(".board-box", { hasText: "Dnešní úkoly" }).locator(".counter")).toHaveText("2/7");
  await expect(overview.locator(".board-box", { hasText: "Program" })).toContainText("Hokej – zápas");
  await expect(overview.locator(".board-box", { hasText: "Brzy" })).toContainText("Koupit stromeček");
});

test("odškrtnutí úkolu v přehledu", async ({ page }) => {
  const tasks = page.locator(".board-box", { hasText: "Dnešní úkoly" });
  await tasks.getByRole("button", { name: /Zalít kytky/ }).click();
  await expect(tasks.locator(".counter")).toHaveText("3/7");
});

test("pozdraví a ukáže moje úkoly", async ({ page }) => {
  await openTab(page, "Úkoly");
  const mine = page.locator(".card", { hasText: "Moje úkoly" });
  await expect(mine).toContainText("Vysát obývák");
  await expect(mine).toContainText("Zalít kytky"); // "kdokoliv" patří i mně
});

test("nadcházející úkoly jsou vidět podle termínu", async ({ page }) => {
  await openTab(page, "Úkoly");
  const upcoming = page.locator(".card", { hasText: "Nadcházející" });
  await expect(upcoming).toContainText("úterý 15. 12.");
  await expect(upcoming).toContainText("Koupit stromeček");
  await expect(upcoming).toContainText("Přihláška na tábor");
  await expect(page.locator(".card", { hasText: "Moje úkoly" })).not.toContainText("Přihláška na tábor");
});

test("úkol s budoucím termínem se objeví v nadcházejících", async ({ page }) => {
  await openTab(page, "Úkoly");
  await page.getByPlaceholder("Co je potřeba udělat?").fill("Vrátit knihy");
  await page.locator('input[type="date"]').fill("2026-12-17");
  await page.getByRole("button", { name: "Přidat úkol" }).click();
  await expect(page.locator(".card", { hasText: "Nadcházející" })).toContainText("Vrátit knihy");
  await expect(page.locator(".card", { hasText: "Moje úkoly" })).not.toContainText("Vrátit knihy");
});

test("přidání úkolu", async ({ page }) => {
  await openTab(page, "Úkoly");
  await page.getByPlaceholder("Co je potřeba udělat?").fill("Umýt auto");
  await page.getByRole("button", { name: "Přidat úkol" }).click();
  await expect(page.locator(".card", { hasText: "Moje úkoly" })).toContainText("Umýt auto");
});

test("opakovaný úkol: nabídne výběr dnů v týdnu", async ({ page }) => {
  await openTab(page, "Úkoly");
  await page.getByPlaceholder("Co je potřeba udělat?").fill("Trénink");
  await page.locator("select").nth(1).selectOption("weekly");
  await expect(page.locator(".days button")).toHaveCount(7);
});

test("seznam: přidat a odškrtnout položku", async ({ page }) => {
  await openTab(page, "Seznamy");
  await page.getByPlaceholder("Přidat položku…").fill("Rohlíky");
  await page.getByRole("button", { name: "+" }).first().click();
  const row = page.locator(".row", { hasText: "Rohlíky" });
  await expect(row).toBeVisible();
  await row.locator(".checkbox").click();
  await expect(row).toHaveClass(/done/);
});

test("vzkaz se objeví na nástěnce", async ({ page }) => {
  await openTab(page, "Nástěnka");
  await page.getByPlaceholder("Napiš vzkaz pro rodinu…").fill("Jdu ven se psem");
  await page.getByRole("button", { name: "Poslat" }).click();
  await expect(page.locator(".card", { hasText: "Vzkazy" })).toContainText("Jdu ven se psem");
});

test("všechny záložky se otevřou bez chyby", async ({ page }) => {
  for (const tab of ["Úkoly", "Kalendář", "Seznamy", "Nástěnka", "Připomínky", "Přehled"]) {
    await openTab(page, tab);
    await expect(page.locator(".bottombar button.active")).toContainText(tab);
  }
  await page.getByRole("button", { name: "Nastavení" }).click();
  await expect(page.locator(".join-code")).toHaveText("K7Q2XM");
});
