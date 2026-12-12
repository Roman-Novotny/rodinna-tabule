// Edge funkce "calendar"
// Načte Google Kalendáře (tajné iCal adresy) všech členů rodiny
// a vrátí události v zadaném období.
//
// Volá ji aplikace: supabase.functions.invoke('calendar', { body: { from, to } })
import { createClient } from "npm:@supabase/supabase-js@2";
import { parseIcs } from "./ics.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { from, to } = await req.json();

    // 1) Kdo volá? (podle přihlašovacího tokenu)
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: req.headers.get("Authorization")! } } },
    );
    const { data: auth } = await userClient.auth.getUser();
    if (!auth.user) return json({ error: "Nejsi přihlášený" }, 401);

    const { data: me, error: meError } = await userClient
      .from("members")
      .select("family_id")
      .eq("id", auth.user.id)
      .single();
    if (meError || !me) return json({ error: "Nejsi přihlášený v rodině" }, 401);

    // 2) Adresy kalendářů celé rodiny (ty jsou soukromé -> service role)
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: feeds } = await admin
      .from("calendar_feeds")
      .select("id, name, ics_url, member_id, members!inner(family_id)")
      .eq("members.family_id", me.family_id);

    // 3) Stáhnout a převést každý kalendář
    const events = [];
    for (const feed of feeds ?? []) {
      try {
        const res = await fetch(feed.ics_url);
        if (!res.ok) continue;
        const text = await res.text();
        for (const ev of parseIcs(text, new Date(from), new Date(to))) {
          events.push({ ...ev, memberId: feed.member_id, source: feed.name });
        }
      } catch (e) {
        console.error("Kalendář se nepodařilo načíst:", feed.name, e);
      }
    }

    return json({ events });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
