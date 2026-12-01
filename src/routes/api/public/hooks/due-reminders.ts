import { createFileRoute } from "@tanstack/react-router";
import { buildPushPayload } from "@block65/webcrypto-web-push";
import { VAPID_PUBLIC_KEY } from "@/lib/push-config";
import { todaySaoPaulo } from "@/lib/format";
import { addDays, messagesFor, type ReminderItem } from "@/lib/reminders";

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

        const today = todaySaoPaulo();
        // Uma consulta para todas as inscrições, agrupadas por usuário.
        const { data: subs } = await supabaseAdmin
          .from("push_subscriptions")
          .select("id, user_id, endpoint, p256dh, auth, remind_days_before, notify_overdue");
        const byUser = new Map<string, NonNullable<typeof subs>>();
        for (const s of subs ?? []) byUser.set(s.user_id, [...(byUser.get(s.user_id) ?? []), s]);
        if (byUser.size === 0) return Response.json({ today, found: 0, sent: 0 });

        // Uma consulta para as despesas agendadas desses usuários: vencidas e até 3 dias à frente.
        const { data: rows } = await supabaseAdmin
          .from("transactions")
          .select("user_id, date, description, category, amount")
          .eq("type", "expense")
          .eq("status", "scheduled")
          .in("user_id", [...byUser.keys()])
          .lte("date", addDays(today, 3));
        const items: ReminderItem[] = (rows ?? []).map((r) => ({ ...r, amount: Number(r.amount) }));

        let sent = 0;
        for (const [, list] of byUser) {
          for (const s of list) {
            for (const body of messagesFor(s, items, today)) {
              try {
                const payload = await buildPushPayload(
                  { data: { title: "Minha Planilha Financeira", body }, options: { ttl: 86400, urgency: "high" } },
                  { endpoint: s.endpoint, expirationTime: null, keys: { p256dh: s.p256dh, auth: s.auth } },
                  { subject: "mailto:avisos@minhaplanilha.app", publicKey: VAPID_PUBLIC_KEY, privateKey: get("vapid_private")! },
                );
                const res = await fetch(s.endpoint, payload);
                if (res.status === 404 || res.status === 410) {
                  await supabaseAdmin.from("push_subscriptions").delete().eq("id", s.id);
                  break;
                } else if (res.ok) sent++;
              } catch (e) {
                console.error("push failed", e);
              }
            }
          }
        }
        return Response.json({ today, found: items.length, sent });
      },
    },
  },
});
