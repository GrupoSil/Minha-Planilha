export interface BalanceRow {
  type: "income" | "expense";
  amount: number;
  date: string;
  status?: "paid" | "scheduled";
}

const cents = (n: number) => Math.round(n * 100);
const signed = (t: BalanceRow) => (t.type === "income" ? cents(t.amount) : -cents(t.amount));

export function monthStartIso(year: number, month: number) {
  return `${String(year).padStart(4, "0")}-${String(month + 1).padStart(2, "0")}-01`;
}

/** Saldos e totais calculados em centavos inteiros e devolvidos em reais. */
export function computeBalances(rows: BalanceRow[], year: number, month: number) {
  const start = monthStartIso(year, month);
  const end = month === 11 ? monthStartIso(year + 1, 0) : monthStartIso(year, month + 1);
  let previous = 0, monthPaid = 0, monthFull = 0, incomeAll = 0, expenseAll = 0;
  for (const t of rows) {
    const v = signed(t);
    if (t.type === "income") incomeAll += v; else expenseAll -= v;
    if (t.date < start) previous += v;
    else if (t.date < end) {
      monthFull += v;
      if (t.type === "income" || t.status !== "scheduled") monthPaid += v;
    }
  }
  return {
    previousBalance: previous / 100,
    currentBalance: (previous + monthPaid) / 100,
    futureBalance: (previous + monthFull) / 100,
    totalIncomeAll: incomeAll / 100,
    totalExpenseAll: expenseAll / 100,
  };
}

export function sumAmounts(rows: { amount: number }[]) {
  return rows.reduce((s, t) => s + cents(t.amount), 0) / 100;
}
