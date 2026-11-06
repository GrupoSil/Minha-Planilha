import { createFileRoute } from "@tanstack/react-router";
import { buildPushPayload } from "@block65/webcrypto-web-push";
import { VAPID_PUBLIC_KEY } from "@/lib/push-config";

function brl(n: number) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function tomorrowSaoPaulo() {
  const now = new Date(Date.now() - 3 * 3600 * 1000 + 24 * 3600 * 1000);
  return now.toISOString().slice(0, 10);
}

export const Route = createFileRoute("/api/public/hooks/due-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace("Bearer ", "");
        if (!token) return new Response("Unauthorized", { status: 401 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: cfg } = await supabaseAdmin
          .from("app_private_config")
          .select("key, value")
          .in("key", ["cron_token", "vapid_private"]);
        const get = (k: string) => cfg?.find((c) => c.key === k)?.value;
        if (!get("cron_token") || token !== get("cron_token")) {
          return new Response("Unauthorized", { status: 401 });
        }

        const due = tomorrowSaoPaulo();
        const { data: items } = await supabaseAdmin
          .from("transactions")
          .select("user_id, description, category, amount")
          .eq("type", "expense")
          .eq("status", "scheduled")
          .eq("date", due);

        let sent = 0;
        for (const t of items ?? []) {
          const { data: subs } = await supabaseAdmin
            .from("push_subscriptions")
            .select("id, endpoint, p256dh, auth")
            .eq("user_id", t.user_id);
          const body = `Fique atento o pagamento de: ${brl(Number(t.amount))}, referente a conta: ${t.description || t.category}, vence amanhã!`;
          for (const s of subs ?? []) {
            try {
              const payload = await buildPushPayload(
                { data: { title: "Minha Planilha Financeira", body }, options: { ttl: 86400, urgency: "high" } },
                { endpoint: s.endpoint, expirationTime: null, keys: { p256dh: s.p256dh, auth: s.auth } },
                { subject: "mailto:avisos@minhaplanilha.app", publicKey: VAPID_PUBLIC_KEY, privateKey: get("vapid_private") },
              );
              const res = await fetch(s.endpoint, payload);
              if (res.status === 404 || res.status === 410) {
                await supabaseAdmin.from("push_subscriptions").delete().eq("id", s.id);
              } else if (res.ok) sent++;
            } catch (e) {
              console.error("push failed", e);
            }
          }
        }
        return Response.json({ due, found: items?.length ?? 0, sent });
      },
    },
  },
});
