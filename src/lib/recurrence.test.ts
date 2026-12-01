import { describe, expect, it } from "vitest";
import { monthlyDates, occurrenceStatus, RECURRENCE_MONTHS } from "./recurrence";

describe("monthlyDates", () => {
  it("cria 12 lançamentos mensais", () => {
    const d = monthlyDates("2026-01-10");
    expect(d).toHaveLength(RECURRENCE_MONTHS);
    expect(d[0]).toBe("2026-01-10");
    expect(d[11]).toBe("2026-12-10");
  });
  it("usa o último dia em meses curtos e volta ao dia original", () => {
    const d = monthlyDates("2026-01-31", 4);
    expect(d).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
  });
  it("respeita ano bissexto e virada de ano", () => {
    expect(monthlyDates("2027-12-31", 3)).toEqual(["2027-12-31", "2028-01-31", "2028-02-29"]);
  });
});

describe("occurrenceStatus", () => {
  it("marca como agendada a despesa de data futura", () => {
    expect(occurrenceStatus("2026-12-10", "2026-12-01", "paid")).toBe("scheduled");
    expect(occurrenceStatus("2026-12-01", "2026-12-01", "paid")).toBe("paid");
  });
});

import { fixedExpensesToCopy, nextMonthDate } from "./recurrence";

describe("repetir despesas fixas no mês seguinte", () => {
  const rows = [
    { type: "expense", kind: "direta", description: "Condomínio", category: "Condomínio", amount: 500, date: "2026-01-31" },
    { type: "expense", kind: "indireta", description: "Mercado", category: "Compras", amount: 200, date: "2026-01-10" },
    { type: "income", description: "Salário", category: "Salário", amount: 3000, date: "2026-01-05" },
    { type: "expense", kind: "direta", description: "Internet", category: "Internet", amount: 100, date: "2026-01-15" },
  ];
  it("copia só as despesas fixas", () => {
    expect(fixedExpensesToCopy(rows, []).map((r) => r.description)).toEqual(["Condomínio", "Internet"]);
  });
  it("não duplica as que já existem no mês seguinte", () => {
    const next = [{ type: "expense", description: "internet", category: "Internet", amount: 110, date: "2026-02-15" }];
    expect(fixedExpensesToCopy(rows, next).map((r) => r.description)).toEqual(["Condomínio"]);
  });
  it("ajusta para o último dia do mês seguinte", () => {
    expect(nextMonthDate("2026-01-31")).toBe("2026-02-28");
  });
});
