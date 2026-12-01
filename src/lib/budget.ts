export type BudgetLevel = "ok" | "warning" | "over";

/** Percentual gasto da meta (em centavos para evitar arredondamento) e nível de alerta: acima de 80% e a partir de 100%. */
export function budgetProgress(spent: number, limit: number): { percent: number; level: BudgetLevel } {
  const s = Math.round(spent * 100);
  const l = Math.round(limit * 100);
  if (l <= 0) return { percent: 0, level: "ok" };
  const percent = (s / l) * 100;
  return { percent, level: s >= l ? "over" : percent > 80 ? "warning" : "ok" };
}

/** Converte "1.234,56" ou "1234.56" em número positivo; null se inválido. */
export function parseLimit(input: string): number | null {
  const t = input.trim().replace(/\s|R\$/g, "");
  const n = Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}
