# Rodinná tabule

Rodinná aplikace: **tablet na zdi** ukazuje dnešní úkoly každého člena, program dne, nákup, jídlo a vzkazy.
Každý člen rodiny má **vlastní účet v mobilu**, odkud vše přidává. Změny se na tabletu objeví hned.

## Náhled

Design „Útulná domácí nástěnka“: teplé papírové barvy, písma Lora a DM Sans, vlastní ikony.

| Tabule (den) | Tabule (noc 22–6 h) |
|---|---|
| ![Tabule](docs/nahled-tabule.png) | ![Tabule v noci](docs/nahled-tabule-noc.png) |

<img src="docs/nahled-mobil.png" alt="Mobil" width="300">

## Co umí

| Funkce | Mobil | Tabule |
|---|---|---|
| Úkoly (jednorázové, denní, vybrané dny v týdnu) | přidat, odškrtnout, smazat | sloupec pro každého člena, odškrtnout prstem |
| Postup dne (kroužek hotové/všechny) | karta postupu | v hlavičce každého sloupce |
| Nadcházející úkoly s budoucím termínem | všechny, jdou odškrtnout dřív | ve spodním pruhu (4 dny) |
| Úkoly „pro kohokoliv“ | ✓ | karta Společné |
| Body za úkoly + týdenní žebříček | ✓ (kdo vede) | body ve sloupci, medaile pro vedoucího |
| Kalendář: Google Kalendáře všech + vlastní události | 14 dní, nejbližší událost s odpočtem | časová osa dne, nejbližší událost člena, další 4 dny |
| Seznamy (Nákup, Domácnost, vlastní…) | ✓ | nákup, ťuknutím odškrtnout |
| Vzkazy pro rodinu | ✓ (papírky) | nejnovější jako papírek |
| Jídelníček na týden | ✓ | dnes + zítra |
| Připomínky s push notifikací (i opakované) | ✓ | – |
| Hodiny, datum, počasí | – | ✓ (barva karty podle počasí) |
| Noční režim (22:00–6:00) | – | tmavé barvy |

V mobilu se všechno přidává tlačítkem **+** (úkol, událost, položka nákupu, vzkaz, připomínka) ve spodním panelu.

## Technologie

- **Frontend:** React + Vite jako PWA (webová apka, jde „nainstalovat“ na plochu)
- **Backend:** Supabase (přihlášení, databáze PostgreSQL, Realtime, Edge Functions)
- **Google Kalendář:** přes tajnou iCal adresu (bez složitého Google OAuth)
- **Notifikace:** Web Push (VAPID), odesílá je edge funkce každou minutu
- **Počasí:** Open-Meteo (zdarma, bez klíče)

Všechno jede na bezplatných tarifech.

---

## Zprovoznění (automaticky přes GitHub)

Repo má tři GitHub Actions:

| Workflow | Kdy běží | Co dělá |
|---|---|---|
| **Testy** (`ci.yml`) | každý push | testy logiky, databáze (RLS), edge funkcí, build a e2e testy v prohlížeči |
| **Nasazení webu** (`deploy-web.yml`) | po úspěšných testech na `main` | postaví apku a nasadí ji na GitHub Pages |
| **Nasazení Supabase** (`deploy-supabase.yml`) | změna ve `supabase/` na `main`, nebo ručně | migrace databáze, edge funkce, jejich tajné hodnoty a cron připomínek |

### 1) Supabase projekt
1. Založ účet na [supabase.com](https://supabase.com) → **New project** (region Frankfurt). Heslo k databázi si ulož.
2. V sekci **Authentication** u přihlašování e-mailem doporučuju vypnout **Confirm email**.
   V **URL Configuration** nastav *Site URL* na adresu webu (`https://UZIVATEL.github.io/rodinna-tabule/`).

### 2) Hodnoty do GitHubu
V repu: **Settings → Secrets and variables → Actions**.

**Variables** (nejsou tajné):

| Název | Kde ho najdu |
|---|---|
| `SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `SUPABASE_ANON_KEY` | tamtéž, klíč `anon` / publishable |
| `SUPABASE_PROJECT_REF` | ID projektu, část adresy `https://ID.supabase.co` |
| `VAPID_PUBLIC_KEY` | `npx web-push generate-vapid-keys` (Public Key) |
| `VAPID_SUBJECT` | `mailto:tvuj@email.cz` |
| `WEATHER_LAT`, `WEATHER_LON`, `WEATHER_PLACE` | souřadnice a název místa pro počasí (nepovinné) |

**Secrets** (tajné):

| Název | Kde ho najdu |
|---|---|
| `SUPABASE_ACCESS_TOKEN` | supabase.com → Account → Access Tokens → Generate |
| `SUPABASE_DB_URL` | Supabase → **Connect** → *Session pooler* URI, doplň heslo k databázi (GitHub neumí IPv6, proto pooler) |
| `VAPID_PRIVATE_KEY` | `npx web-push generate-vapid-keys` (Private Key) |
| `CRON_SECRET` | libovolné dlouhé náhodné heslo |

### 3) Spustit nasazení
**Actions → Nasazení Supabase → Run workflow**, potom **Actions → Nasazení webu → Run workflow**.
Hotová apka běží na `https://UZIVATEL.github.io/rodinna-tabule/`.

### Vývoj u sebe
```bash
cp .env.example .env     # doplň stejné hodnoty jako ve Variables (s předponou VITE_)
npm install
npm run dev              # apka na http://localhost:5173
npm test                 # logika + databáze (RLS) v PGlite
npm run test:e2e         # tablet + mobil v prohlížeči (falešná data, bez Supabase)
deno test --allow-read   # převod Google Kalendáře v edge funkci
```

Ruční nasazení bez GitHubu: spusť `supabase/migrations/*.sql` a `supabase/cron.template.sql` (s doplněnými hodnotami)
v SQL Editoru a edge funkce nasaď přes `npx supabase functions deploy`.

---

## První spuštění

1. **Ty:** otevři adresu apky → *Registrovat* → **Založit rodinu**.
2. V **Nastavení** (tvoje kolečko vpravo nahoře) je **kód rodiny**.
3. **Ostatní:** zaregistrují se → *Připojit se k rodině* → zadají kód.
4. V mobilu: *Přidat na plochu* (Android: menu ⋮, iPhone: Sdílet) → v **Připomínkách** zapnout notifikace.
5. Každý si v Nastavení může přidat svůj **Google Kalendář** (návod je přímo v apce).

## Tablet na zeď (Android)

1. Vytvoř pro tablet **vlastní účet** (např. `tabule@…`), připoj ho kódem rodiny
   a zaškrtni **„Tohle zařízení je tabule“**. Tablet pak rovnou ukazuje tabuli.
2. Nainstaluj **Fully Kiosk Browser** (Google Play) a v jeho nastavení:
   - jako *Start URL* zadej adresu apky
   - zapni ponechání displeje zapnutého a spuštění po startu tabletu
   - nastav plán vypínání displeje (např. 23:00–6:00)
3. Tablet nech trvale na nabíječce (ideálně omez nabíjení na 80 %, pokud to tablet umí).

> Tip: tabuli si můžeš zobrazit i na mobilu, v Nastavení přes **Zobrazit tabuli**. Zpět se dostaneš přes ⚙️ vpravo nahoře.

---

## Struktura projektu

```
supabase/
  migrations/                 tabulky, zabezpečení (RLS), založení/připojení rodiny
  cron.template.sql           spouštění připomínek každou minutu
  config.toml                 nastavení pro Supabase CLI
  functions/calendar/         načtení Google Kalendářů (iCal) -> události
  functions/send-reminders/   odeslání push notifikací
public/
  sw.js                       service worker (push notifikace)
  manifest.webmanifest        instalace na plochu
  icons/sprite.svg            vlastní ikony (komponenta Icon)
tests/
  db.test.js                  testy databáze a zabezpečení (PGlite)
  e2e/                        testy v prohlížeči s falešnými daty
docs/                         náhledy do README
.github/workflows/            testy a automatické nasazení
src/
  App.jsx                     rozcestník: přihlášení / založení rodiny / tabule / mobil
  api.js                      všechny dotazy do databáze
  family.jsx                  sdílené info o rodině (já, členové)
  lib/                        logika bez UI: datumy, úkoly, události, počasí, české texty, push, hooky
  components/                 malé komponenty (avatar, kroužek, karta úkolu, spodní panel, ikony…)
  styles.css                  vzhled (barvy, písma, noční režim)
  pages/                      obrazovky (Board = tabule, ostatní = mobil)
```

### Jak to funguje
- **Bezpečnost:** každá tabulka má sloupec `family_id` a pravidlo RLS „vidíš jen svou rodinu“.
  Tajné adresy kalendářů vidí jen jejich majitel; edge funkce je čte přes service klíč.
- **Živé aktualizace:** hook `useLive` načte data a poslouchá změny tabulek přes Supabase Realtime.
  Jako pojistka načítá znovu i po probuzení zařízení a každých 5 minut.
- **Úkoly:** jednorázový úkol se po termínu přenáší, dokud není splněný.
  Opakované úkoly mají záznam o splnění pro každý den (`task_done`), z něj se počítají body.

## Známá omezení
- Google Kalendář je **jen ke čtení** a Google feed se může zpozdit (minuty až hodiny).
  Události, které se mají objevit hned, přidávej přímo v apce.
- Opakované připomínky se při změně letního/zimního času posunou o hodinu.
- Na iPhonu fungují notifikace jen u apky přidané na plochu (iOS 16.4+).

## Nápady na další verzi
- Ranní souhrn dne jako notifikace
- Narozeniny a svátky (český kalendář jmen)
- Odměny za body (např. 50 bodů = kino)
- Fotky z rodinného alba jako spořič na noc
