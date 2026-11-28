// Supabase Edge Function: admin-users
// Lets a signed-in ADMIN create, update, reset the password of, and delete users.
// This needs the service-role key, so it must run on the server, never in the browser.
// Deploy: supabase functions deploy admin-users
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const DOMAIN = "users.taxwrapper.in"; // usernames become username@users.taxwrapper.in
const emailOf = (u: string) => `${u}@${DOMAIN}`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // Who is calling? Use their own token, then check they are an active admin.
  const caller = createClient(url, anon, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
  const { data: who } = await caller.auth.getUser();
  if (!who?.user) return json({ error: "Not signed in" }, 401);
  const admin = createClient(url, service);
  const { data: me } = await admin.from("profiles").select("role,active").eq("id", who.user.id).single();
  if (!me || me.role !== "admin" || !me.active) return json({ error: "Admins only" }, 403);

  let body: any;
  try { body = await req.json(); } catch { return json({ error: "Bad JSON" }, 400); }
  const { action } = body;
  const username = String(body.username ?? "").trim().toLowerCase();
  const okName = /^[a-z0-9._-]{3,30}$/.test(username);
  const okPass = (p: unknown) => typeof p === "string" && p.length >= 8 && p.length <= 72;

  if (action === "create") {
    if (!okName) return json({ error: "Username: 3-30 letters, numbers, . _ -" }, 400);
    if (!okPass(body.password)) return json({ error: "Password must be 8 to 72 characters" }, 400);
    const { data, error } = await admin.auth.admin.createUser({
      email: emailOf(username), password: body.password, email_confirm: true,
    });
    if (error) return json({ error: error.message }, 400);
    const { error: e2 } = await admin.from("profiles").insert({
      id: data.user!.id, username, full_name: String(body.full_name ?? "").slice(0, 80),
      role: body.role === "admin" ? "admin" : "user",
      perms: body.perms ?? { tds: true, inv: true, cal: true, tax: true },
    });
    if (e2) { await admin.auth.admin.deleteUser(data.user!.id); return json({ error: e2.message }, 400); }
    return json({ ok: true, id: data.user!.id });
  }

  const id = String(body.id ?? "");
  if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: "Bad user id" }, 400);

  if (action === "reset_password") {
    if (!okPass(body.password)) return json({ error: "Password must be 8 to 72 characters" }, 400);
    const { error } = await admin.auth.admin.updateUserById(id, { password: body.password });
    return error ? json({ error: error.message }, 400) : json({ ok: true });
  }
  if (action === "update") {
    // An admin may not remove their own admin rights or switch themselves off.
    if (id === who.user.id && (body.role === "user" || body.active === false))
      return json({ error: "You cannot demote or disable your own account" }, 400);
    const patch: Record<string, unknown> = {};
    if (typeof body.full_name === "string") patch.full_name = body.full_name.slice(0, 80);
    if (body.role === "admin" || body.role === "user") patch.role = body.role;
    if (typeof body.active === "boolean") patch.active = body.active;
    if (body.perms && typeof body.perms === "object") patch.perms = body.perms;
    const { error } = await admin.from("profiles").update(patch).eq("id", id);
    if (!error && patch.active === false) await admin.auth.admin.signOut(id).catch(() => {});
    return error ? json({ error: error.message }, 400) : json({ ok: true });
  }
  if (action === "delete") {
    if (id === who.user.id) return json({ error: "You cannot delete your own account" }, 400);
    const { error } = await admin.auth.admin.deleteUser(id); // profile, invoices, masters cascade
    return error ? json({ error: error.message }, 400) : json({ ok: true });
  }
  return json({ error: "Unknown action" }, 400);
});
