import { describe, expect, it } from "vitest";
import { computeBalances, sumAmounts, type BalanceRow } from "./balance";
import { todaySaoPaulo } from "./format";

const rows: BalanceRow[] = [
  { type: "income", amount: 1000, date: "2026-10-05" },
  { type: "expense", amount: 300, date: "2026-10-10", status: "paid" },
  { type: "income", amount: 500, date: "2026-11-01" },
  { type: "expense", amount: 100, date: "2026-11-03", status: "paid" },
  { type: "expense", amount: 200, date: "2026-11-25", status: "scheduled" },
  { type: "expense", amount: 50, date: "2026-12-01", status: "scheduled" },
];

describe("saldos", () => {
  it("receitas do mês incluem o saldo líquido anterior e apenas receitas do mês selecionado", () => {
    expect(computeBalances(rows, 2026, 10).incomeWithPrevious).toBe(1200);
  });
  it("saldo do mês desconta somente despesas pagas das receitas com saldo anterior", () => {
    const result = computeBalances(rows, 2026, 10);
    expect(result.currentBalance).toBe(result.incomeWithPrevious - 100);
  });
  it("saldo anterior soma tudo antes do mês", () => {
    expect(computeBalances(rows, 2026, 10).previousBalance).toBe(700);
  });
  it("despesa agendada fica fora do saldo atual", () => {
    expect(computeBalances(rows, 2026, 10).currentBalance).toBe(1100);
  });
  it("saldo futuro inclui agendadas do mês", () => {
    expect(computeBalances(rows, 2026, 10).futureBalance).toBe(900);
  });
  it("soma centavos sem erro de arredondamento", () => {
    expect(sumAmounts([{ amount: 0.1 }, { amount: 0.2 }])).toBe(0.3);
    const r = computeBalances([
      { type: "income", amount: 0.1, date: "2026-11-01" },
      { type: "income", amount: 0.2, date: "2026-11-02" },
    ], 2026, 10);
    expect(r.totalIncomeAll).toBe(0.3);
    expect(r.currentBalance).toBe(0.3);
  });
});

describe("hoje em Brasília", () => {
  it("após as 21h (UTC-3) ainda é o mesmo dia", () => {
    expect(todaySaoPaulo(new Date("2026-11-29T00:30:00Z"))).toBe("2026-11-28");
    expect(todaySaoPaulo(new Date("2026-11-28T23:59:00-03:00"))).toBe("2026-11-28");
  });
});

import { monthlyEvolution } from "./balance";

describe("monthlyEvolution", () => {
  it("soma receitas e despesas dos últimos 6 meses, atravessando o ano", () => {
    const evo = monthlyEvolution([
      { type: "income", amount: 0.1, date: "2027-01-05" },
      { type: "income", amount: 0.2, date: "2027-01-06" },
      { type: "expense", amount: 50, date: "2026-08-10", status: "scheduled" },
      { type: "expense", amount: 99, date: "2026-07-31" },
    ], 2027, 0);
    expect(evo).toHaveLength(6);
    expect(evo[0]).toMatchObject({ year: 2026, month: 7, expense: 50 });
    expect(evo[5]).toMatchObject({ year: 2027, month: 0, income: 0.3, expense: 0 });
  });
});
