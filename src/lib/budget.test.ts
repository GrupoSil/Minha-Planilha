import { describe, expect, it } from "vitest";
import { budgetProgress, parseLimit } from "./budget";

describe("budgetProgress", () => {
  it("fica normal até 80%", () => expect(budgetProgress(80, 100).level).toBe("ok"));
  it("alerta acima de 80%", () => expect(budgetProgress(80.01, 100).level).toBe("warning"));
  it("estoura a partir de 100%", () => {
    expect(budgetProgress(100, 100).level).toBe("over");
    expect(budgetProgress(150, 100).percent).toBe(150);
  });
  it("não erra no arredondamento de centavos", () => expect(budgetProgress(0.1 + 0.2, 0.3).level).toBe("over"));
});

describe("parseLimit", () => {
  it("aceita formato brasileiro", () => expect(parseLimit("1.234,56")).toBe(1234.56));
  it("recusa zero ou texto", () => {
    expect(parseLimit("0")).toBeNull();
    expect(parseLimit("abc")).toBeNull();
  });
});
