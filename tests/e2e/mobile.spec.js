// Mobilní aplikace (Roman, sobota 12. 12. 2026 13:24, falešná data)
import { test, expect } from "@playwright/test";
import { preparePage } from "./setup.js";

test.beforeEach(async ({ page }) => {
  page.errors = await preparePage(page);
  await page.goto("/");
});

test.afterEach(async ({ page }) => {
  expect(page.errors).toEqual([]);
});

const openTab = (page, name) => page.getByRole("navigation").getByRole("button", { name }).click();

// Tlačítko + -> výběr -> formulář ve spodním panelu
async function openForm(page, option) {
  await page.getByRole("button", { name: "Přidat", exact: true }).click();
  await page.getByRole("dialog", { name: "Přidat" }).getByRole("button", { name: option }).click();
  return page.getByRole("dialog");
}

test("hlavička s oslovením a karta postupu", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Ahoj, Romane" })).toBeVisible();
  await expect(page.getByText("sobota 12. prosince")).toBeVisible();
  await expect(page.getByRole("img", { name: "Hotovo 1 z 3" })).toHaveText("1/3");
  await expect(page.getByRole("heading", { name: "Ještě 2 úkoly" })).toBeVisible();
  await expect(page.getByText("Tento týden máš")).toContainText("3 body · Ema vede s 6");
});

test("nejbližší událost s odpočtem a další událostí", async ({ page }) => {
  const next = page.locator(".next-event");
  await expect(next).toContainText("15:00");
  await expect(next).toContainText("za 1:36");
  await expect(next).toContainText("Hokej – zápas");
  await expect(next).toContainText("Pak 17:00 Vánoční trhy na náměstí s celou rodinou");
});

test("moje úkoly s popiskem opakování", async ({ page }) => {
  await expect(page.getByRole("button", { name: /^Vysát obývák/ })).toContainText("každou sobotu");
  await expect(page.getByRole("button", { name: /^Vynést tříděný odpad/ })).toContainText("st a so");
  await expect(page.getByRole("button", { name: /^Zalít kytky/ })).toContainText("kdokoliv");
});

test("odškrtnutí úkolu posune kroužek postupu", async ({ page }) => {
  await page.getByRole("button", { name: /^Vysát obývák/ }).click();
  await expect(page.getByRole("img", { name: "Hotovo 2 z 3" })).toHaveText("2/3");
  await expect(page.getByRole("heading", { name: "Ještě 1 úkol" })).toBeVisible();
  await page.getByRole("button", { name: /^Vynést tříděný odpad/ }).click();
  await expect(page.getByRole("heading", { name: "Hotovo!" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Hotovo 3 z 3" })).toHaveText("✓");
});

test("nadcházející úkoly a odkaz na nákup", async ({ page }) => {
  await expect(page.getByRole("button", { name: /^Koupit stromeček/ })).toContainText("úterý 15. 12.");
  await expect(page.getByRole("button", { name: /^Přihláška na tábor/ })).toBeVisible();
  await expect(page.getByText("Nákup · 7")).toBeVisible();
  await page.getByText("Nákup · 7").locator("..").getByRole("button", { name: "Otevřít" }).click();
  await expect(page.getByPlaceholder("Přidat položku…")).toBeVisible();
});

test("odkaz Rodinná tabule otevře celý přehled a ozubené kolo vrátí zpět", async ({ page }) => {
  await page.getByText("Rodinná tabule").locator("..").getByRole("button", { name: "Otevřít" }).click();
  await expect(page.getByRole("region", { name: "Ema" })).toContainText("Uklidit si pokoj");
  await expect(page.locator(".box", { hasText: "Dnes vaříme" })).toContainText("Svíčková");
  await page.getByRole("button", { name: "Zpět do aplikace" }).click();
  await expect(page.getByRole("heading", { name: "Ahoj, Romane" })).toBeVisible();
});

test("Všechny: ukáže úkoly ostatních a správu úkolů", async ({ page }) => {
  await page.getByRole("button", { name: "Všechny" }).click();
  await expect(page.getByText("Ostatní dnes")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Uklidit si pokoj/ })).toContainText("od včera");
  await expect(page.getByRole("button", { name: "Smazat úkol Vynést tříděný odpad" })).toBeVisible(); // můj
  await expect(page.getByRole("button", { name: "Smazat úkol Vyvenčit Rexe" })).toHaveCount(0); // cizí
});

test("tlačítko + nabídne všech pět možností", async ({ page }) => {
  await page.getByRole("button", { name: "Přidat", exact: true }).click();
  const menu = page.getByRole("dialog", { name: "Přidat" });
  for (const option of ["Úkol", "Událost", "Položka nákupu", "Vzkaz", "Připomínka"]) {
    await expect(menu.getByRole("button", { name: option })).toBeVisible();
  }
  await menu.getByRole("button", { name: "Zavřít" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("přidání úkolu ve spodním panelu", async ({ page }) => {
  const sheet = await openForm(page, "Úkol");
  await expect(sheet).toHaveAccessibleName("Nový úkol");
  await sheet.getByPlaceholder("Co je potřeba udělat?").fill("Umýt auto");
  await sheet.getByRole("button", { name: "Přidat úkol" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Umýt auto/ })).toBeVisible();
});

test("úkol s budoucím termínem se objeví v nadcházejících", async ({ page }) => {
  const sheet = await openForm(page, "Úkol");
  await sheet.getByPlaceholder("Co je potřeba udělat?").fill("Vrátit knihy");
  await sheet.locator('input[type="date"]').fill("2026-12-17");
  await sheet.getByRole("button", { name: "Přidat úkol" }).click();
  await expect(page.getByRole("button", { name: /^Vrátit knihy/ })).toContainText("čtvrtek 17. 12.");
  await expect(page.getByRole("heading", { name: "Ještě 2 úkoly" })).toBeVisible(); // dnešní se nezměnily
});

test("opakovaný úkol: nabídne výběr dnů v týdnu", async ({ page }) => {
  const sheet = await openForm(page, "Úkol");
  await sheet.getByRole("combobox", { name: "Opakování" }).selectOption("weekly");
  await expect(sheet.locator(".days button")).toHaveCount(7);
});

test("položka nákupu z tlačítka + i přímo v seznamu", async ({ page }) => {
  const sheet = await openForm(page, "Položka nákupu");
  await sheet.getByPlaceholder("Co koupit?").fill("Mouka");
  await sheet.getByRole("button", { name: "Přidat do seznamu" }).click();
  await expect(page.getByText("Nákup · 8")).toBeVisible();

  await openTab(page, "Seznamy");
  await expect(page.locator(".row", { hasText: "Mouka" })).toBeVisible();
  await page.getByPlaceholder("Přidat položku…").fill("Rohlíky");
  await page.getByRole("button", { name: "Přidat položku" }).click();
  const row = page.locator(".row", { hasText: "Rohlíky" });
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Hotovo" }).click();
  await expect(row).toHaveClass(/done/);
});

test("vzkaz se objeví na nástěnce", async ({ page }) => {
  const sheet = await openForm(page, "Vzkaz");
  await sheet.getByPlaceholder("Napiš vzkaz pro rodinu…").fill("Jdu ven se psem");
  await sheet.getByRole("button", { name: "Poslat" }).click();
  await openTab(page, "Nástěnka");
  await expect(page.locator(".notes")).toContainText("Jdu ven se psem");
});

test("událost a připomínka z tlačítka +", async ({ page }) => {
  let sheet = await openForm(page, "Událost");
  await expect(sheet).toHaveAccessibleName("Nová událost");
  await sheet.getByPlaceholder("Co se děje?").fill("Kino");
  await sheet.getByRole("button", { name: "Přidat do kalendáře" }).click();
  await openTab(page, "Kalendář");
  await expect(page.locator(".event", { hasText: "Kino" })).toContainText("celý den");

  sheet = await openForm(page, "Připomínka");
  await expect(sheet).toHaveAccessibleName("Nová připomínka");
  await sheet.getByPlaceholder("Na co připomenout?").fill("Zalít zahrádku");
  await sheet.getByRole("button", { name: "Naplánovat" }).click();
  await openTab(page, "Připomínky");
  await expect(page.locator(".row", { hasText: "Zalít zahrádku" })).toBeVisible();
});

test("všechny záložky se otevřou bez chyby", async ({ page }) => {
  for (const tab of ["Kalendář", "Seznamy", "Nástěnka", "Připomínky", "Dnes"]) {
    await openTab(page, tab);
    await expect(page.getByRole("navigation").locator("button.active")).toContainText(tab);
  }
  await page.getByRole("button", { name: "Nastavení" }).click();
  await expect(page.locator(".join-code")).toHaveText("K7Q2XM");
});

// ---------------------------------------------------------------------
// Měsíční kalendář
// ---------------------------------------------------------------------
async function openMonth(page) {
  await openTab(page, "Kalendář");
  await page.getByRole("tab", { name: "Měsíc" }).click();
}
const cell = (page, label) => page.getByRole("button", { name: new RegExp("^" + label) });

test("kalendář: přepnutí na měsíc a výběr dne s narozeninami", async ({ page }) => {
  await openTab(page, "Kalendář");
  await expect(page.getByRole("tab", { name: "Týden" })).toHaveAttribute("aria-selected", "true"); // výchozí seznam
  await page.getByRole("tab", { name: "Měsíc" }).click();
  await expect(page.getByRole("heading", { name: "Prosinec 2026" })).toBeVisible();

  await cell(page, "pátek 18. prosince 2026").click();
  const day = page.getByRole("complementary", { name: "Vybraný den" });
  await expect(day).toContainText("Pátek 18. 12.");
  await expect(day).toContainText("2 události");
  await expect(day).toContainText("Táta má narozeniny");
  await expect(day).toContainText("45 let");
  await expect(day).toContainText("Večeře venku");
  await expect(day.locator("img[src$='vecere.svg']")).toBeVisible(); // nálepka podle názvu
});

test("kalendář: nálepky v buňkách (automaticky i ručně vybraná)", async ({ page }) => {
  await openMonth(page);
  await expect(cell(page, "pondělí 14. prosince 2026").locator("img[src$='zubar.svg']")).toBeVisible();
  await expect(cell(page, "pátek 11. prosince 2026").locator("img[src$='auto.svg']")).toBeVisible(); // „STK“
  await expect(cell(page, "neděle 20. prosince 2026").locator("img[src$='kino.svg']")).toBeVisible(); // ručně
});

test("kalendář: jde listovat libovolně daleko a narozeniny jsou každý rok", async ({ page }) => {
  await openMonth(page);
  for (let i = 0; i < 12; i++) await page.getByRole("button", { name: "Další" }).click();
  await expect(page.getByRole("heading", { name: "Prosinec 2027" })).toBeVisible();
  await cell(page, "sobota 18. prosince 2027").click();
  await expect(page.getByRole("complementary", { name: "Vybraný den" })).toContainText("46 let");

  for (let i = 0; i < 30; i++) await page.getByRole("button", { name: "Předchozí" }).click();
  await expect(page.getByRole("heading", { name: "Červen 2025" })).toBeVisible();
  await page.locator(".month-nav").getByRole("button", { name: "Dnes" }).click();
  await expect(page.getByRole("heading", { name: "Prosinec 2026" })).toBeVisible();
});

test("nová událost s ručně vybranou nálepkou", async ({ page }) => {
  const sheet = await openForm(page, "Událost");
  await sheet.getByPlaceholder("Co se děje?").fill("Prohlídka");
  await expect(sheet.getByRole("radio", { name: /Automaticky/ })).toHaveAttribute("aria-checked", "true");
  await sheet.getByRole("button", { name: "Další…" }).click();
  await sheet.getByRole("radio", { name: "Zubař" }).click();
  await sheet.getByRole("button", { name: "Přidat do kalendáře" }).click();
  await openTab(page, "Kalendář");
  await expect(page.locator(".event", { hasText: "Prohlídka" }).locator("img[src$='zubar.svg']")).toBeVisible();
});

test("narozeniny v nastavení s připomínkou každý rok", async ({ page }) => {
  await page.getByRole("button", { name: "Nastavení" }).click();
  await page.getByPlaceholder("Jméno (např. Babička)").fill("Babička");
  await page.getByLabel("Datum narození").fill("1950-12-20");
  await page.getByRole("button", { name: "Přidat narozeniny" }).click();
  await expect(page.locator(".row", { hasText: "Babička" })).toContainText("20. 12. 1950");

  await openTab(page, "Připomínky");
  await expect(page.locator(".row", { hasText: "Zítra má narozeniny Babička" })).toContainText("každý rok");

  await openMonth(page);
  await cell(page, "neděle 20. prosince 2026").click();
  await expect(page.getByRole("complementary", { name: "Vybraný den" })).toContainText("Babička má narozeniny");
});

// ---------------------------------------------------------------------
// Úkoly: víc lidí, úprava a mazání jen se správnými právy, potvrzení
// ---------------------------------------------------------------------
test("úkol pro víc lidí: každý dostane vlastní", async ({ page }) => {
  const sheet = await openForm(page, "Úkol");
  await sheet.getByPlaceholder("Co je potřeba udělat?").fill("Uklidit garáž");
  await sheet.getByRole("button", { name: "Roman" }).click();
  await sheet.getByRole("button", { name: "Ema" }).click();
  await expect(sheet.getByText("každý dostane svůj")).toBeVisible();
  await sheet.getByRole("button", { name: "Přidat úkol" }).click();

  await expect(page.getByRole("button", { name: /^Uklidit garáž/ })).toHaveCount(1); // moje
  await page.getByRole("button", { name: "Všechny" }).click();
  await expect(page.getByRole("button", { name: /^Uklidit garáž/ })).toHaveCount(2); // + Emin v „Ostatní dnes“
});

test("upravit smí jen zadavatel, smazat zadavatel nebo adresát – s potvrzením", async ({ page }) => {
  await page.getByRole("button", { name: "Všechny" }).click();
  // Vysát obývák: zadal Roman -> upravit i smazat
  await expect(page.getByRole("button", { name: "Upravit úkol Vysát obývák" })).toBeVisible();
  // Uklidit si pokoj: zadala Máma, patří Emě -> Roman nesmí nic
  await expect(page.getByRole("button", { name: "Upravit úkol Uklidit si pokoj" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Smazat úkol Uklidit si pokoj" })).toHaveCount(0);
  // Vyvenčit Rexe: zadala Máma, patří Emě -> nic; Zalít kytky (kdokoliv, zadala Máma) -> nic
  await expect(page.getByRole("button", { name: "Smazat úkol Zalít kytky" })).toHaveCount(0);

  // Úprava
  await page.getByRole("button", { name: "Upravit úkol Vysát obývák" }).click();
  const sheet = page.getByRole("dialog", { name: "Upravit úkol" });
  await sheet.getByPlaceholder("Co je potřeba udělat?").fill("Vysát celý byt");
  await sheet.getByRole("button", { name: "Uložit změny" }).click();
  await expect(page.getByRole("button", { name: /^Vysát celý byt/ })).toBeVisible();

  // Smazání: nejdřív Zrušit, pak Smazat
  await page.getByRole("button", { name: "Smazat úkol Vysát celý byt" }).click();
  const confirmSheet = page.getByRole("dialog", { name: "Opravdu?" });
  await expect(confirmSheet).toContainText("Smazat úkol „Vysát celý byt“?");
  await confirmSheet.getByRole("button", { name: "Zrušit" }).click();
  await expect(page.getByRole("button", { name: /^Vysát celý byt/ })).toBeVisible();

  await page.getByRole("button", { name: "Smazat úkol Vysát celý byt" }).click();
  await page.getByRole("dialog", { name: "Opravdu?" }).getByRole("button", { name: "Smazat" }).click();
  await expect(page.getByRole("button", { name: /^Vysát celý byt/ })).toHaveCount(0);
});

test("smazání vzkazu a připomínky se nejdřív potvrdí", async ({ page }) => {
  await openTab(page, "Připomínky");
  await page.getByRole("button", { name: "Smazat Vynést popelnici" }).click();
  await expect(page.getByRole("dialog", { name: "Opravdu?" })).toContainText("Smazat připomínku „Vynést popelnici“?");
  await page.getByRole("dialog", { name: "Opravdu?" }).getByRole("button", { name: "Zrušit" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("tlačítko ⋯ přímo u úkolu: upravit a smazat jen se správnými právy", async ({ page }) => {
  // Vysát obývák: zadal Roman -> má ⋯ s oběma možnostmi
  await page.getByRole("button", { name: "Možnosti úkolu Vysát obývák" }).click();
  const menu = page.getByRole("dialog", { name: "Vysát obývák" });
  await expect(menu.getByRole("button", { name: "Upravit úkol" })).toBeVisible();
  await menu.getByRole("button", { name: "Upravit úkol" }).click();
  await page.getByRole("dialog", { name: "Upravit úkol" }).getByPlaceholder("Co je potřeba udělat?").fill("Vysát pokoj");
  await page.getByRole("button", { name: "Uložit změny" }).click();
  await expect(page.getByRole("button", { name: /^Vysát pokoj/ })).toBeVisible();

  await page.getByRole("button", { name: "Možnosti úkolu Vysát pokoj" }).click();
  await page.getByRole("dialog", { name: "Vysát pokoj" }).getByRole("button", { name: "Smazat úkol" }).click();
  await page.getByRole("dialog", { name: "Opravdu?" }).getByRole("button", { name: "Smazat" }).click();
  await expect(page.getByRole("button", { name: /^Vysát pokoj/ })).toHaveCount(0);

  // Zalít kytky: kdokoliv, zadala Máma -> žádné ⋯
  await expect(page.getByRole("button", { name: "Možnosti úkolu Zalít kytky" })).toHaveCount(0);
});

test("karta Pro tebe ukáže nová upozornění a jde označit jako přečtená", async ({ page }) => {
  const card = page.getByRole("region", { name: "Pro tebe" });
  await expect(card).toContainText("Nový úkol pro tebe");
  await expect(card).toContainText("Vysát obývák · zadal(a) Máma");
  await card.getByRole("button", { name: "Přečteno" }).click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("region", { name: "Pro tebe" })).toHaveCount(0); // pamatuje si to
});

test("upozornění přes ntfy: zapnout, odkaz na odběr, vypnout s potvrzením", async ({ page }) => {
  await openTab(page, "Připomínky");
  const ntfy = page.getByLabel("Upozornění přes ntfy");
  await ntfy.getByRole("button", { name: "Zapnout upozornění přes ntfy" }).click();
  await expect(ntfy).toContainText("Upozornění přes ntfy jsou zapnutá");
  const topic = await ntfy.locator(".ntfy-topic").innerText();
  expect(topic).toMatch(/^rodinna-tabule-[a-z0-9]{24}$/);
  await expect(ntfy.getByRole("link", { name: "Přihlásit odběr v ntfy" })).toHaveAttribute("href", "ntfy://ntfy.sh/" + topic);

  await ntfy.getByRole("button", { name: "Vypnout ntfy" }).click();
  await page.getByRole("dialog", { name: "Opravdu?" }).getByRole("button", { name: "Vypnout" }).click();
  await expect(ntfy.getByRole("button", { name: "Zapnout upozornění přes ntfy" })).toBeVisible();
});

// ---------------------------------------------------------------------
// Push notifikace: skutečný service worker v prohlížeči
// ---------------------------------------------------------------------
// Doručí zprávu service workeru stejně jako Google (protokol Chromu) a vrátí zobrazená oznámení
async function deliverPush(page, data) {
  const cdp = await page.context().newCDPSession(page);
  const registrationId = new Promise((resolve) =>
    cdp.on("ServiceWorker.workerRegistrationUpdated", ({ registrations }) => {
      const reg = registrations.find((r) => !r.isDeleted);
      if (reg) resolve(reg.registrationId);
    })
  );
  await cdp.send("ServiceWorker.enable");
  const origin = new URL(page.url()).origin;
  await cdp.send("ServiceWorker.deliverPushMessage", { origin, registrationId: await registrationId, data });
}

async function shownNotifications(page) {
  return page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    return (await registration.getNotifications()).map((n) => ({ title: n.title, body: n.body, badge: n.badge }));
  });
}

test.describe("push notifikace", () => {
  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["notifications"]);
    // Prohlížeč v testech nemá spojení na Google – odběr nahradíme falešným
    await page.addInitScript(() => {
      let sub = null;
      const fake = (key) => ({
        endpoint: "https://fcm.googleapis.com/fcm/send/test-telefon",
        options: { applicationServerKey: key },
        toJSON: () => ({ endpoint: "https://fcm.googleapis.com/fcm/send/test-telefon", keys: { p256dh: "p", auth: "a" } }),
        unsubscribe: async () => { sub = null; return true; },
      });
      PushManager.prototype.getSubscription = async () => sub;
      PushManager.prototype.subscribe = async (opts) => (sub = fake(opts.applicationServerKey));
    });
    await page.reload();
    await page.evaluate(() => navigator.serviceWorker.ready);
  });

  test("zpráva ze serveru se ukáže jako oznámení (i když není JSON)", async ({ page }) => {
    await deliverPush(page, JSON.stringify({ title: "Nový úkol pro tebe", body: "Vynést koš · zadal(a) Máma" }));
    await expect.poll(() => shownNotifications(page)).toContainEqual(
      expect.objectContaining({ title: "Nový úkol pro tebe", body: "Vynést koš · zadal(a) Máma" })
    );
    await deliverPush(page, "obyčejný text");
    await expect.poll(() => shownNotifications(page)).toContainEqual(expect.objectContaining({ title: "Rodinná tabule", body: "obyčejný text" }));
    const [first] = await shownNotifications(page);
    expect(first.badge).toContain("badge-96.png");
  });

  test("zapnutí notifikací, uložení odběru na server a zkouška v telefonu", async ({ page }) => {
    await openTab(page, "Připomínky");
    // Odběr se uložil už při otevření aplikace (povolení bylo dané)
    await expect(page.getByText("Notifikace jsou na tomto zařízení zapnuté.")).toBeVisible();
    await page.getByRole("button", { name: "1. Vyzkoušet oznámení v telefonu" }).click();
    const result = page.getByRole("list", { name: "Výsledek zkoušky" });
    await expect(result).toContainText("✓ Povolení oznámení: granted");
    await expect(result).toContainText("✓ Service worker: běží");
    await expect(result).toContainText("✓ Odběr v telefonu: fcm.googleapis.com");
    await expect(result).toContainText("✓ Server tenhle telefon zná: ano");
    await expect(result).toContainText("✓ Android oznámení přijal");
    await expect.poll(() => shownNotifications(page)).toContainEqual(expect.objectContaining({ title: "Rodinná tabule" }));
  });
});
