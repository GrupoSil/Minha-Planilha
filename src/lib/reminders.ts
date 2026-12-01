export type RemindDays = 0 | 1 | 3;
export const REMIND_OPTIONS: { value: RemindDays; label: string }[] = [
  { value: 0, label: "No dia" },
  { value: 1, label: "1 dia antes" },
  { value: 3, label: "3 dias antes" },
];

/** Soma dias a uma data YYYY-MM-DD (sem fuso). */
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export interface ReminderSub { user_id: string; remind_days_before: number; notify_overdue: boolean }
export interface ReminderItem { user_id: string; date: string; amount: number; description: string; category: string }

const when = (days: number) => (days === 0 ? "vence hoje!" : days === 1 ? "vence amanhã!" : `vence em ${days} dias!`);
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Mensagens para uma inscrição: vencimentos na antecedência escolhida e, se ativado, agendadas já vencidas. */
export function messagesFor(sub: ReminderSub, items: ReminderItem[], today: string): string[] {
  const target = addDays(today, sub.remind_days_before);
  const mine = items.filter((i) => i.user_id === sub.user_id);
  const out = mine
    .filter((i) => i.date === target)
    .map((i) => `Fique atento o pagamento de: ${brl(Number(i.amount))}, referente a conta: ${i.description || i.category}, ${when(sub.remind_days_before)}`);
  if (sub.notify_overdue) {
    for (const i of mine.filter((x) => x.date < today)) {
      out.push(`Despesa vencida e não paga: ${brl(Number(i.amount))}, referente a conta: ${i.description || i.category}, venceu em ${i.date.split("-").reverse().join("/")}.`);
    }
  }
  return out;
}
