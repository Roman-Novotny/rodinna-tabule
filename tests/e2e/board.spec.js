// Tabule na tabletu
import { test, expect } from "@playwright/test";
import { preparePage } from "./setup.js";

test.beforeEach(async ({ page }) => {
  page.errors = await preparePage(page);
  await page.goto("/?board");
});

test.afterEach(async ({ page }) => {
  expect(page.errors).toEqual([]);
});

test("ukazuje hodiny, datum a počasí", async ({ page }) => {
  await expect(page.locator(".clock")).toHaveText("13:24");
  await expect(page.locator(".board-date")).toContainText("12. prosince");
  await expect(page.locator(".weather-temp")).toHaveText("2°");
});

test("ukazuje dnešní úkoly podle členů", async ({ page }) => {
  const tasks = page.locator(".board-box", { hasText: "Dnešní úkoly" });
  await expect(tasks.locator(".counter")).toHaveText("2/7");
  await expect(tasks).toContainText("Vysát obývák");
  await expect(tasks).toContainText("Uklidit si pokoj"); // nesplněný po termínu se přenáší
});

test("odškrtnutí úkolu prstem zvýší počet hotových", async ({ page }) => {
  const tasks = page.locator(".board-box", { hasText: "Dnešní úkoly" });
  await tasks.getByRole("button", { name: /Zalít kytky/ }).click();
  await expect(tasks.locator(".counter")).toHaveText("3/7");
  await expect(tasks.getByRole("button", { name: /Zalít kytky/ })).toHaveClass(/done/);
});

test("box Brzy ukazuje úkoly na příští týden", async ({ page }) => {
  const soon = page.locator(".board-box", { hasText: "Brzy" });
  await expect(soon).toContainText("Koupit stromeček");
  await expect(soon).toContainText("úterý 15. 12.");
  await expect(soon).not.toContainText("Přihláška na tábor"); // až za 20 dní
  await expect(page.locator(".board-box", { hasText: "Dnešní úkoly" })).not.toContainText("Koupit stromeček");
});

test("program obsahuje Google i vlastní události", async ({ page }) => {
  const program = page.locator(".board-box", { hasText: "Program" });
  await expect(program).toContainText("Hokej – zápas");
  await expect(program).toContainText("Vánoční trhy na náměstí");
  await expect(program).toContainText("celý den");
});

test("ťuknutí na položku nákupu ji odškrtne", async ({ page }) => {
  const shopping = page.locator(".board-box", { hasText: "Nákup" });
  await expect(shopping.locator(".counter")).toHaveText("7");
  await shopping.getByRole("button", { name: "Mléko" }).click();
  await expect(shopping.locator(".counter")).toHaveText("6");
  await expect(shopping).not.toContainText("Mléko");
});

test("vaří se, vzkazy a žebříček", async ({ page }) => {
  await expect(page.locator(".meal-today")).toHaveText("Svíčková s knedlíkem");
  await expect(page.locator(".board-box", { hasText: "Vzkazy" })).toContainText("nabíječku");
  await expect(page.locator(".ranking .rank").first()).toContainText("Ema");
});
