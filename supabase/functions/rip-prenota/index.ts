import nodemailer from "npm:nodemailer@7.0.13";
import { handle } from "./core.js";

const env = (k: string) => Deno.env.get(k) ?? "";
const base = env("SUPABASE_URL") + "/rest/v1/rpc/";
// chiave segreta nuova se c'è, altrimenti quella storica (un JWT, che va anche in Authorization)
const key: string = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}").default ?? env("SUPABASE_SERVICE_ROLE_KEY");
const auth: Record<string, string> = key.startsWith("ey") ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };

async function rpc(fn: string, args: Record<string, unknown> = {}) {
  const r = await fetch(base + fn, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${await r.text()}`);
  return r.status === 204 ? null : await r.json();
}

// Gmail con "password per le app". La porta 465 è l'unica ammessa qui.
const user = env("SMTP_USER").trim(), pass = env("SMTP_PASS").replace(/\s/g, "");
const box = user && pass ? nodemailer.createTransport({ host: env("SMTP_HOST") || "smtp.gmail.com", port: 465, secure: true, auth: { user, pass }, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 10000 }) : null;

Deno.serve((req) => handle(req, {
  api: (p_action: string, p: unknown) => rpc("rip_api", { p_action, p }),
  claim: () => rpc("rip_outbox_claim"),
  done: (p_id: number, p_error: string | null) => rpc("rip_outbox_done", { p_id, p_error }),
  send: box ? (m: unknown) => box.sendMail(m as never) : null,
  from: user,
}));
