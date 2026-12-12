// Edge funkce "send-reminders"
// Spouští ji každou minutu databáze (viz supabase/cron.sql).
// Najde připomínky, jejichž čas nastal, a pošle push notifikace do mobilů.
// Pošle i upozornění z tabulky notifications (nový úkol, nová událost…).
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3";

webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT")!, // např. "mailto:roman@example.com"
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

const DAY_MS = 24 * 60 * 60 * 1000;

// Výsledky odeslání do ntfy (kvůli kontrole v odpovědi funkce)
const ntfyLog: string[] = [];

Deno.serve(async (req) => {
  // Ochrana: funkci smí spustit jen náš cron
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) {
    return new Response("Zakázáno", { status: 403 });
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const now = new Date();
  const { data: due } = await admin
    .from("reminders")
    .select("*")
    .is("sent_at", null)
    .lte("remind_at", now.toISOString());

  let sent = 0;
  for (const reminder of due ?? []) {
    sent += await sendToRecipients(admin, reminder, { title: "Připomínka", body: reminder.text });
    await planNext(admin, reminder, now);
  }

  // Upozornění (nový úkol, nová událost…); starší než den už neposílat
  const { data: notes } = await admin
    .from("notifications")
    .select("*")
    .is("sent_at", null)
    .gte("created_at", new Date(now.getTime() - DAY_MS).toISOString());

  for (const note of notes ?? []) {
    sent += await sendToRecipients(admin, note, { title: note.title, body: note.body });
    await admin.from("notifications").update({ sent_at: now.toISOString() }).eq("id", note.id);
  }

  return new Response(JSON.stringify({ reminders: due?.length ?? 0, notifications: notes?.length ?? 0, sent, ntfy: ntfyLog.splice(0) }), {
    headers: { "Content-Type": "application/json" },
  });
});

// Pošle notifikaci adresátovi (nebo všem v rodině, když member_id = null)
async function sendToRecipients(
  // deno-lint-ignore no-explicit-any
  admin: any,
  target: { family_id: string; member_id: string | null },
  message: { title: string; body: string },
): Promise<number> {
  let query = admin.from("members").select("id").eq("family_id", target.family_id).eq("is_board", false);
  if (target.member_id) query = query.eq("id", target.member_id);
  const { data: members } = await query;
  const ids = (members ?? []).map((m: { id: string }) => m.id);
  if (ids.length === 0) return 0;

  const { data: subs } = await admin.from("push_subscriptions").select("*").in("member_id", ids);
  let count = await sendNtfy(admin, ids, message);

  const payload = JSON.stringify(message);
  for (const sub of subs ?? []) {
    try {
      // Vysoká priorita: Android jinak při zhasnutém displeji / úsporném režimu doručení zdrží
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        payload,
        { urgency: "high", TTL: 24 * 60 * 60 },
      );
      count++;
    } catch (e) {
      // 404/410 = telefon už odběr zrušil -> smazat
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await admin.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      } else {
        console.error("Push se nepovedl:", e);
      }
    }
  }
  return count;
}

// Jednorázová připomínka -> označit jako odeslanou.
// Opakovaná -> posunout na další den / týden / rok.
// deno-lint-ignore no-explicit-any
async function planNext(admin: any, reminder: any, now: Date) {
  if (reminder.repeat === "none") {
    await admin.from("reminders").update({ sent_at: now.toISOString() }).eq("id", reminder.id);
    return;
  }

  const next = new Date(reminder.remind_at);
  while (next.getTime() <= now.getTime()) {
    if (reminder.repeat === "yearly") next.setUTCFullYear(next.getUTCFullYear() + 1);
    else next.setTime(next.getTime() + (reminder.repeat === "daily" ? DAY_MS : 7 * DAY_MS));
  }

  await admin.from("reminders").update({ remind_at: next.toISOString() }).eq("id", reminder.id);
}

// Upozornění přes aplikaci ntfy (každý má vlastní tajný kanál na ntfy.sh)
async function sendNtfy(
  // deno-lint-ignore no-explicit-any
  admin: any,
  memberIds: string[],
  message: { title: string; body: string },
): Promise<number> {
  const { data: topics, error } = await admin.from("ntfy_topics").select("topic").in("member_id", memberIds);
  if (error) ntfyLog.push("db: " + error.message);
  let count = 0;
  for (const { topic } of topics ?? []) {
    try {
      const res = await fetch("https://ntfy.sh/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          title: message.title,
          message: message.body,
          priority: 4, // vysoká: zvuk a vyskočí i při zamčeném telefonu
          click: "https://roman-novotny.github.io/rodinna-tabule/",
        }),
      });
      if (res.ok) {
        count++;
        ntfyLog.push("ok");
      } else {
        const text = await res.text();
        ntfyLog.push(`${res.status} ${text.slice(0, 120)}`);
        console.error("ntfy odmítl zprávu:", res.status, text);
      }
    } catch (e) {
      ntfyLog.push("chyba: " + String(e).slice(0, 120));
      console.error("ntfy se nepovedl:", e);
    }
  }
  return count;
}
