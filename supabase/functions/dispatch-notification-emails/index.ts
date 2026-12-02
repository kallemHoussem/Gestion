const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Content-Type": "application/json",
};

type OutboxRow = {
  id: string;
  recipient_email: string;
  title: string;
  body: string;
  href: string;
  attempts: number;
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors });

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char] ?? char);

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return json({ error: "POST required" }, 405);

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const bearer = request.headers.get("Authorization");
  if (!serviceKey || bearer !== `Bearer ${serviceKey}`) {
    return json({ error: "Service role authorization required" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("NOTIFICATION_EMAIL_FROM");
  const siteUrl = Deno.env.get("SITE_URL");
  if (!supabaseUrl || !resendKey || !from || !siteUrl) {
    return json({ error: "Configure RESEND_API_KEY, NOTIFICATION_EMAIL_FROM and SITE_URL secrets" }, 503);
  }

  const base = supabaseUrl.replace(/\/$/, "");
  const pendingUrl = new URL(`${base}/rest/v1/notification_email_outbox`);
  pendingUrl.searchParams.set("select", "id,recipient_email,title,body,href,attempts");
  pendingUrl.searchParams.set("delivered_at", "is.null");
  pendingUrl.searchParams.set("attempts", "lt.5");
  pendingUrl.searchParams.set("next_attempt_at", `lte.${new Date().toISOString()}`);
  pendingUrl.searchParams.set("order", "created_at.asc");
  pendingUrl.searchParams.set("limit", "50");

  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };
  const pending = await fetch(pendingUrl, { headers });
  if (!pending.ok) return json({ error: "Unable to read email outbox", detail: await pending.text() }, 502);
  const rows = await pending.json() as OutboxRow[];

  let delivered = 0;
  let failed = 0;
  for (const row of rows) {
    const now = new Date().toISOString();
    const safePath = /^\/(ar|fr|en)\//.test(row.href) && !row.href.includes("..")
      ? row.href
      : "/ar/notifications";
    const link = new URL(safePath, siteUrl).toString();
    const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;line-height:1.7"><h2>${escapeHtml(row.title)}</h2><p>${escapeHtml(row.body)}</p><p><a href="${escapeHtml(link)}">Open Jibli Marketplace</a></p></div>`;
    let messageId: string | null = null;
    let errorText: string | null = null;
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `jibli-notification-${row.id}`,
        },
        body: JSON.stringify({
          from,
          to: [row.recipient_email],
          subject: row.title,
          html,
          text: `${row.body}\n\n${link}`,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(JSON.stringify(payload).slice(0, 900));
      messageId = typeof payload.id === "string" ? payload.id : null;
    } catch (error) {
      errorText = String(error).slice(0, 900);
    }

    const nextAttempts = row.attempts + 1;
    const patch = errorText
      ? {
          attempts: nextAttempts,
          last_attempt_at: now,
          last_error: errorText,
          next_attempt_at: new Date(Date.now() + Math.min(6 * 60 * 60_000, 60_000 * 2 ** nextAttempts)).toISOString(),
        }
      : {
          attempts: nextAttempts,
          last_attempt_at: now,
          delivered_at: now,
          provider_message_id: messageId,
          last_error: null,
        };
    const update = await fetch(`${base}/rest/v1/notification_email_outbox?id=eq.${row.id}`, {
      method: "PATCH",
      headers: { ...headers, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(patch),
    });
    if (!update.ok) {
      failed++;
      continue;
    }
    if (errorText) failed++;
    else delivered++;
  }

  return json({ processed: rows.length, delivered, failed });
});