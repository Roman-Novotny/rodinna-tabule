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

test("pozdraví a ukáže moje úkoly", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Ahoj, Roman" })).toBeVisible();
  const mine = page.locator(".card", { hasText: "Moje úkoly" });
  await expect(mine).toContainText("Vysát obývák");
  await expect(mine).toContainText("Zalít kytky"); // "kdokoliv" patří i mně
});

test("přidání úkolu", async ({ page }) => {
  await page.getByPlaceholder("Co je potřeba udělat?").fill("Umýt auto");
  await page.getByRole("button", { name: "Přidat úkol" }).click();
  await expect(page.locator(".card", { hasText: "Moje úkoly" })).toContainText("Umýt auto");
});

test("opakovaný úkol: nabídne výběr dnů v týdnu", async ({ page }) => {
  await page.getByPlaceholder("Co je potřeba udělat?").fill("Trénink");
  await page.locator("select").nth(1).selectOption("weekly");
  await expect(page.locator(".days button")).toHaveCount(7);
});

test("seznam: přidat a odškrtnout položku", async ({ page }) => {
  await page.locator(".bottombar").getByRole("button", { name: /Seznamy/ }).click();
  await page.getByPlaceholder("Přidat položku…").fill("Rohlíky");
  await page.getByRole("button", { name: "+" }).first().click();
  const row = page.locator(".row", { hasText: "Rohlíky" });
  await expect(row).toBeVisible();
  await row.locator(".checkbox").click();
  await expect(row).toHaveClass(/done/);
});

test("vzkaz se objeví na nástěnce", async ({ page }) => {
  await page.locator(".bottombar").getByRole("button", { name: /Nástěnka/ }).click();
  await page.getByPlaceholder("Napiš vzkaz pro rodinu…").fill("Jdu ven se psem");
  await page.getByRole("button", { name: "Poslat" }).click();
  await expect(page.locator(".card", { hasText: "Vzkazy" })).toContainText("Jdu ven se psem");
});

test("všechny záložky se otevřou bez chyby", async ({ page }) => {
  for (const tab of ["Kalendář", "Seznamy", "Nástěnka", "Připomínky", "Dnes"]) {
    await page.locator(".bottombar").getByRole("button", { name: new RegExp(tab) }).click();
    await expect(page.locator(".bottombar button.active")).toContainText(tab);
  }
  await page.getByRole("button", { name: "Nastavení" }).click();
  await expect(page.locator(".join-code")).toHaveText("K7Q2XM");
});
