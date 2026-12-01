/** Quantidade de lançamentos criados por "Repetir todo mês" (o mês escolhido + 11 seguintes). */
export const RECURRENCE_MONTHS = 12;

/**
 * Datas mensais (YYYY-MM-DD) a partir de `start`, mantendo o dia original e
 * usando o último dia do mês quando ele não existir (ex.: 31 → 28/02 → 31/03).
 */
export function monthlyDates(start: string, count: number = RECURRENCE_MONTHS): string[] {
  const [y, m, d] = start.split("-").map(Number);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const total = (m - 1) + i;
    const year = y + Math.floor(total / 12);
    const month = total % 12; // 0-11
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const day = Math.min(d, lastDay);
    out.push(`${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  }
  return out;
}

/** Despesas futuras de uma repetição entram como agendadas; as já vencidas mantêm o status escolhido. */
export function occurrenceStatus<S extends string>(date: string, today: string, chosen: S): S | "scheduled" {
  return date > today ? "scheduled" : chosen;
}
