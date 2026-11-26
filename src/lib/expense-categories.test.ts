import { describe, expect, it } from "vitest";
import { EXPENSE_CATEGORIES, expenseCategoryOptions, spendingColor } from "./expense-categories";

describe("expense category options", () => {
  it.each(["Moradia / Aluguel", "Lazer e Passeios", "Assinaturas e Streaming", "Educação e Cursos", "Cuidados Pessoais", "Investimentos e Reserva"])("offers %s without replacing existing categories", (name) => {
    expect(EXPENSE_CATEGORIES).toContain(name);
    expect(EXPENSE_CATEGORIES).toContain("Plano de Saúde");
    expect(EXPENSE_CATEGORIES).toContain("DAS MEI");
  });
  it("retains custom and previously selected category names", () => {
    expect(expenseCategoryOptions(["Pet"], "Categoria antiga")).toEqual(expect.arrayContaining(["Pet", "Categoria antiga", "Alimentação"]));
  });
  it("deduplicates personal categories that match new defaults", () => {
    expect(expenseCategoryOptions(["assinaturas e streaming"], "Assinaturas e Streaming").filter((c) => c.toLocaleLowerCase("pt-BR") === "assinaturas e streaming")).toEqual(["Assinaturas e Streaming"]);
  });
  it("keeps category colors independent of amount ordering", () => {
    expect(spendingColor("Alimentação")).toBe("var(--spending-15)");
    expect(spendingColor("Internet")).toBe("var(--spending-7)");
  });
});