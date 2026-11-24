import { describe, expect, it } from "vitest";
import { compareMonths, monthBounds } from "./financial-analysis";

const rows = [
  { type: "expense", category: "Alimentação", amount: 100, date: "2026-10-15", status: "paid" },
  { type: "expense", category: "Combustível", amount: 200, date: "2026-10-20", status: "paid" },
  { type: "income", category: "Salário", amount: 1000, date: "2026-11-01" },
  { type: "expense", category: "Alimentação", amount: 150, date: "2026-11-15", status: "paid" },
  { type: "expense", category: "Combustível", amount: 100, date: "2026-11-20", status: "scheduled" },
  { type: "expense", category: "Internet", amount: 50, date: "2026-11-25", status: "paid" },
  { type: "expense", category: "Internet", amount: 999, date: "2026-12-01", status: "paid" },
];

describe("monthly spending analysis", () => {
  it("groups only the selected month's expenses, including scheduled expenses", () => {
    const { current } = compareMonths(rows, 2026, 10);
    expect(current.income).toBe(1000);
    expect(current.expenses).toBe(300);
    expect(current.scheduled).toBe(100);
    expect(current.categories).toEqual([
      { category: "Alimentação", amount: 150, percent: 50 },
      { category: "Combustível", amount: 100, percent: 100 / 300 * 100 },
      { category: "Internet", amount: 50, percent: 50 / 300 * 100 },
    ]);
  });
  it("identifies increases and decreases against the immediately preceding month", () => {
    const { changes } = compareMonths(rows, 2026, 10);
    expect(changes.find((c) => c.category === "Alimentação")).toMatchObject({ difference: 50, percent: 50 });
    expect(changes.find((c) => c.category === "Combustível")).toMatchObject({ difference: -100, percent: -50 });
  });
  it("does not invent percentage increases from a zero baseline", () => {
    expect(compareMonths(rows, 2026, 10).changes.find((c) => c.category === "Internet")?.percent).toBeNull();
  });
  it("compares January to December of the previous year", () => {
    expect(monthBounds(2026, 0)).toEqual({ previous: "2025-12-01", start: "2026-01-01", end: "2026-02-01" });
  });
  it("distinguishes absent previous records from registered months", () => {
    expect(compareMonths(rows, 2026, 9).previous.count).toBe(0);
  });
  it("sums currency without floating-point drift", () => {
    expect(compareMonths([
      { type: "expense", category: "Compras", amount: 0.1, date: "2026-11-01" },
      { type: "expense", category: "Compras", amount: 0.2, date: "2026-11-02" },
    ], 2026, 10).current.expenses).toBe(0.3);
  });
});