// Edge funkce "send-reminders"
// Spouští ji každou minutu databáze (viz supabase/cron.sql).
// Najde připomínky, jejichž čas nastal, a pošle push notifikace do mobilů.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3";

webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT")!, // např. "mailto:roman@example.com"
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

const DAY_MS = 24 * 60 * 60 * 1000;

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
    sent += await sendToRecipients(admin, reminder);
    await planNext(admin, reminder, now);
  }

  return new Response(JSON.stringify({ reminders: due?.length ?? 0, sent }), {
    headers: { "Content-Type": "application/json" },
  });
});

// Pošle notifikaci adresátovi (nebo všem v rodině, když member_id = null)
// deno-lint-ignore no-explicit-any
async function sendToRecipients(admin: any, reminder: any): Promise<number> {
  let query = admin.from("members").select("id").eq("family_id", reminder.family_id).eq("is_board", false);
  if (reminder.member_id) query = query.eq("id", reminder.member_id);
  const { data: members } = await query;
  const ids = (members ?? []).map((m: { id: string }) => m.id);
  if (ids.length === 0) return 0;

  const { data: subs } = await admin.from("push_subscriptions").select("*").in("member_id", ids);

  const payload = JSON.stringify({ title: "🔔 Připomínka", body: reminder.text });
  let count = 0;
  for (const sub of subs ?? []) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        payload,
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
