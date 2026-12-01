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

export interface FixedCopyRow { type: string; kind?: string; description: string; category: string; amount: number; date: string }

/** Mesma data no mês seguinte, usando o último dia quando o mês for mais curto. */
export function nextMonthDate(date: string): string {
  return monthlyDates(date, 2)[1];
}

/**
 * Despesas fixas do mês para copiar no mês seguinte, pulando as que já existem lá
 * (mesma descrição e categoria), para o botão não duplicar se for clicado duas vezes.
 */
export function fixedExpensesToCopy<T extends FixedCopyRow>(monthRows: T[], nextMonthRows: FixedCopyRow[]): T[] {
  const key = (r: FixedCopyRow) => `${r.description.trim().toLocaleLowerCase("pt-BR")}|${r.category}`;
  const existing = new Set(nextMonthRows.filter((r) => r.type === "expense").map(key));
  return monthRows.filter((r) => r.type === "expense" && (r.kind ?? "direta") === "direta" && !existing.has(key(r)));
}
