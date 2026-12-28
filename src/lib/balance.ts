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
  let previous = 0, monthPaid = 0, monthFull = 0, monthIncome = 0, incomeAll = 0, expenseAll = 0;
  for (const t of rows) {
    const v = signed(t);
    if (t.type === "income") incomeAll += v; else expenseAll -= v;
    if (t.date < start) previous += v;
    else if (t.date < end) {
      monthFull += v;
      if (t.type === "income") monthIncome += v;
      if (t.type === "income" || t.status !== "scheduled") monthPaid += v;
    }
  }
  return {
    previousBalance: previous / 100,
    incomeWithPrevious: (previous + monthIncome) / 100,
    currentBalance: (previous + monthPaid) / 100,
    futureBalance: (previous + monthFull) / 100,
    totalIncomeAll: incomeAll / 100,
    totalExpenseAll: expenseAll / 100,
  };
}

export function sumAmounts(rows: { amount: number }[]) {
  return rows.reduce((s, t) => s + cents(t.amount), 0) / 100;
}

/** Receitas e despesas (todas, pagas e agendadas) dos `count` meses até o mês escolhido, em centavos e devolvidas em reais. */
export function monthlyEvolution(rows: BalanceRow[], year: number, month: number, count = 6) {
  const months = Array.from({ length: count }, (_, i) => {
    const total = year * 12 + month - (count - 1 - i);
    return { year: Math.floor(total / 12), month: total % 12 };
  });
  const keyOf = (y: number, m: number) => monthStartIso(y, m).slice(0, 7);
  const sums = new Map(months.map((m) => [keyOf(m.year, m.month), { income: 0, expense: 0 }]));
  for (const t of rows) {
    const s = sums.get(t.date.slice(0, 7));
    if (!s) continue;
    if (t.type === "income") s.income += cents(t.amount); else s.expense += cents(t.amount);
  }
  return months.map((m) => {
    const s = sums.get(keyOf(m.year, m.month))!;
    return { ...m, income: s.income / 100, expense: s.expense / 100 };
  });
}
