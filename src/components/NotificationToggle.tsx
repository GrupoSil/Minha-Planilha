import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { VAPID_PUBLIC_KEY } from "@/lib/push-config";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { REMIND_OPTIONS, type RemindDays } from "@/lib/reminders";

function urlB64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export function NotificationToggle() {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [days, setDays] = useState<RemindDays>(1);
  const [overdue, setOverdue] = useState(true);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    setSupported(true);
    navigator.serviceWorker.getRegistration("/push-sw.js").then(async (reg) => {
      const sub = await reg?.pushManager.getSubscription();
      setEnabled(!!sub && Notification.permission === "granted");
      if (sub) {
        const { data } = await supabase.from("push_subscriptions").select("remind_days_before, notify_overdue").eq("endpoint", sub.endpoint).maybeSingle();
        if (data) { setDays(data.remind_days_before as RemindDays); setOverdue(data.notify_overdue); }
      }
    });
  }, []);

  async function enable() {
    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        toast.error("Permissão de notificações negada no navegador.");
        return;
      }
      const reg = await navigator.serviceWorker.register("/push-sw.js");
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlB64ToUint8Array(VAPID_PUBLIC_KEY),
        }));
      const json = sub.toJSON();
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Faça login novamente.");
      const { error } = await supabase.from("push_subscriptions").upsert(
        { user_id: u.user.id, endpoint: json.endpoint!, p256dh: json.keys!.p256dh, auth: json.keys!.auth },
        { onConflict: "endpoint" },
      );
      if (error) throw error;
      setEnabled(true);
      toast.success("Avisos ativados! Toque no sino para escolher quando avisar.");
    } catch (e) {
      toast.error("Não foi possível ativar os avisos: " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    const reg = await navigator.serviceWorker.getRegistration("/push-sw.js");
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      await sub.unsubscribe();
    }
    setEnabled(false);
    setBusy(false);
    toast.success("Avisos desativados.");
  }

  async function savePrefs(patch: { remind_days_before?: RemindDays; notify_overdue?: boolean }) {
    const reg = await navigator.serviceWorker.getRegistration("/push-sw.js");
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    const { error } = await supabase.from("push_subscriptions").update(patch).eq("endpoint", sub.endpoint);
    if (error) { toast.error("Não foi possível salvar a preferência."); return; }
    if (patch.remind_days_before !== undefined) setDays(patch.remind_days_before);
    if (patch.notify_overdue !== undefined) setOverdue(patch.notify_overdue);
    toast.success("Preferência de aviso salva.");
  }

  if (!supported) return null;
  if (!enabled) {
    return (
      <Button variant="outline" size="icon" disabled={busy} onClick={enable}
        title="Ativar avisos de vencimento" aria-label="Ativar avisos de vencimento">
        <BellOff className="h-4 w-4" />
      </Button>
    );
  }
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" disabled={busy} title="Avisos de vencimento" aria-label="Avisos de vencimento">
          <Bell className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-3">
        <p className="text-sm font-semibold">Avisos de vencimento</p>
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">Quando avisar as despesas agendadas (às 8h):</p>
          <div className="grid grid-cols-3 gap-1.5">
            {REMIND_OPTIONS.map((o) => (
              <Button key={o.value} type="button" size="sm" variant={days === o.value ? "default" : "outline"}
                className="h-auto whitespace-normal px-2 py-1.5 text-xs" aria-pressed={days === o.value}
                onClick={() => void savePrefs({ remind_days_before: o.value })}>
                {o.label}
              </Button>
            ))}
          </div>
        </div>
        <label className="flex items-start gap-2 text-sm">
          <Checkbox checked={overdue} onCheckedChange={(v) => void savePrefs({ notify_overdue: v === true })} className="mt-0.5" />
          <span>Avisar também despesas agendadas vencidas e não pagas</span>
        </label>
        <Button type="button" variant="ghost" size="sm" className="w-full text-destructive" onClick={disable} disabled={busy}>
          Desativar avisos neste aparelho
        </Button>
      </PopoverContent>
    </Popover>
  );
}
