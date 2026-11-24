import { z } from "zod";

export interface FinancialRow {
  type: string;
  amount: number | string;
  category: string;
  date: string;
  status?: string | null;
}

export const analysisPeriodSchema = z.object({
  year: z.number().int().min(1900).max(9999),
  month: z.number().int().min(0).max(11),
});

export const financialAdviceSchema = z.object({
  summary: z.string().min(1).max(1000),
  tips: z.array(z.object({ title: z.string().min(1).max(100), text: z.string().min(1).max(700) })).min(1).max(3),
  caution: z.string().max(700),
});
export type FinancialAdvice = z.infer<typeof financialAdviceSchema>;

export function monthBounds(year: number, month: number) {
  const prefix = (y: number, m: number) => `${String(y).padStart(4, "0")}-${String(m + 1).padStart(2, "0")}-01`;
  return {
    previous: prefix(month === 0 ? year - 1 : year, month === 0 ? 11 : month - 1),
    start: prefix(year, month),
    end: prefix(month === 11 ? year + 1 : year, month === 11 ? 0 : month + 1),
  };
}

export function summarizeMonth(rows: FinancialRow[], start: string, end: string) {
  const categories = new Map<string, number>();
  let income = 0, expenses = 0, scheduled = 0, count = 0;
  for (const row of rows) {
    if (row.date < start || row.date >= end) continue;
    const amount = Number(row.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const cents = Math.round(amount * 100);
    count++;
    if (row.type === "income") income += cents;
    else if (row.type === "expense") {
      expenses += cents;
      if (row.status === "scheduled") scheduled += cents;
      const category = row.category.trim() || "Outras Despesas";
      categories.set(category, (categories.get(category) ?? 0) + cents);
    }
  }
  return {
    count, income: income / 100, expenses: expenses / 100, scheduled: scheduled / 100,
    categories: [...categories].map(([category, cents]) => ({ category, amount: cents / 100, percent: expenses ? cents / expenses * 100 : 0 }))
      .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category)),
  };
}

export function compareMonths(rows: FinancialRow[], year: number, month: number) {
  const bounds = monthBounds(year, month);
  const current = summarizeMonth(rows, bounds.start, bounds.end);
  const previous = summarizeMonth(rows, bounds.previous, bounds.start);
  const names = new Set([...current.categories, ...previous.categories].map((c) => c.category));
  const changes = [...names].map((category) => {
    const now = current.categories.find((c) => c.category === category)?.amount ?? 0;
    const before = previous.categories.find((c) => c.category === category)?.amount ?? 0;
    const difference = Math.round((now - before) * 100) / 100;
    return { category, current: now, previous: before, difference, percent: before > 0 ? difference / before * 100 : null };
  }).sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference));
  return { current, previous, changes };
}