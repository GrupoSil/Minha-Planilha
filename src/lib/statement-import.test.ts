import { describe, expect, it } from "vitest";
import { suggestModule, buildRows, decodeText, detectDelimiter, detectHeaderRow, parseBrAmount, parseBrDate, parseCsv, suggestMapping, toRecord, type BuildOptions } from "./statement-import";

const opt = (module: "account" | "meal", existing: BuildOptions["existing"] = []): BuildOptions => ({
  module, existing, expenseCategories: ["Alimentação", "Outras Despesas"], incomeCategories: ["Salário", "Outras Receitas"],
});

describe("datas brasileiras", () => {
  it("aceita dd/mm/aaaa, dd/mm/aa e aaaa-mm-dd", () => {
    expect(parseBrDate("05/03/2026")).toBe("2026-03-05");
    expect(parseBrDate("05/03/26")).toBe("2026-03-05");
    expect(parseBrDate("2026-03-05")).toBe("2026-03-05");
  });
  it("recusa datas impossíveis", () => {
    expect(parseBrDate("31/02/2026")).toBeNull();
    expect(parseBrDate("Saldo")).toBeNull();
  });
});

describe("valores brasileiros", () => {
  it.each([
    ["1.234,56", 1234.56], ["R$ 1.234,56", 1234.56], ["-50,00", -50], ["(50,00)", -50],
    ["50,00 D", -50], ["50,00 C", 50], ["R$ -10,5", -10.5],
  ])("%s → %s", (raw, v) => expect(parseBrAmount(raw)).toBe(v));
  it("texto não é valor", () => expect(parseBrAmount("abc")).toBeNull());
});

describe("cabeçalho", () => {
  it("pula linhas de título do extrato", () => {
    const rows = [["Banco X - Extrato"], ["Período: 03/2026"], ["Data", "Histórico", "Valor"], ["01/03/2026", "Mercado", "-10,00"]];
    expect(detectHeaderRow(rows)).toBe(2);
    expect(suggestMapping(rows[2]!)).toMatchObject({ date: 0, description: 1, amount: 2 });
  });
  it("reconhece débito, crédito e categoria", () => {
    expect(suggestMapping(["Data", "Descrição", "Débito", "Crédito", "Categoria"])).toMatchObject({ debit: 2, credit: 3, category: 4 });
  });
});

describe("CSV", () => {
  it("detecta separador e aspas", () => {
    const text = 'Data;Descrição;Valor\n01/03/2026;"Padaria; centro";-5,00';
    expect(detectDelimiter(text)).toBe(";");
    expect(parseCsv(text, ";")[1]).toEqual(["01/03/2026", "Padaria; centro", "-5,00"]);
  });
  it("lê Windows-1252 quando não é UTF-8", () => {
    expect(decodeText(new Uint8Array([0x44, 0xe9, 0x62]))).toBe("Déb");
  });
});

describe("débito e crédito", () => {
  it("crédito vira receita e débito vira despesa", () => {
    const rows = [["Data", "Descrição", "Débito", "Crédito"], ["01/03/2026", "Salário", "", "3.000,00"], ["02/03/2026", "Luz", "120,00", ""]];
    const { rows: out } = buildRows(rows, 0, suggestMapping(rows[0]!), opt("account"));
    expect(out.map((r) => [r.type, r.amount])).toEqual([["income", 3000], ["expense", 120]]);
  });
  it("coluna D/C define o sentido", () => {
    const rows = [["Data", "Histórico", "Valor", "D/C"], ["01/03/2026", "Pix", "80,00", "C"], ["01/03/2026", "Tarifa", "8,00", "D"]];
    const { rows: out } = buildRows(rows, 0, suggestMapping(rows[0]!), opt("account"));
    expect(out.map((r) => r.type)).toEqual(["income", "expense"]);
  });
});

describe("linhas ignoradas e com erro", () => {
  it("ignora saldo, totais e cabeçalho repetido; erro vem desmarcado com motivo", () => {
    const rows = [["Data", "Histórico", "Valor"], ["", "Saldo anterior", "100,00"], ["Data", "Histórico", "Valor"], ["32/13/2026", "Mercado", "-5,00"], ["", "Total", "-5,00"]];
    const { rows: out } = buildRows(rows, 0, suggestMapping(rows[0]!), opt("account"));
    expect(out.map((r) => r.state)).toEqual(["ignored", "ignored", "error", "ignored"]);
    expect(out[2]).toMatchObject({ selected: false, reason: "Data inválida" });
  });
});

describe("duplicados", () => {
  const rows = [["Data", "Descrição", "Valor"], ["01/03/2026", "Mercado", "-10,00"], ["01/03/2026", "mercado", "-10,00"], ["02/03/2026", "Farmácia", "-20,00"]];
  it("marca repetida no arquivo e já existente no módulo, desmarcadas", () => {
    const { rows: out, fileRepeats } = buildRows(rows, 0, suggestMapping(rows[0]!), opt("account", [{ date: "2026-03-02", description: "Farmácia", amount: 20 }]));
    expect(out.map((r) => [r.state, r.selected])).toEqual([["valid", true], ["duplicate", false], ["duplicate", false]]);
    expect(fileRepeats).toBe(1);
  });
});

describe("regras dos módulos", () => {
  const rows = [["Data", "Descrição", "Valor", "Categoria"], ["01/03/2026", "Restaurante", "-30,00", "alimentação"], ["02/03/2026", "Loja", "-9,00", "Inexistente"]];
  it("Minha conta: despesa paga, tipo fixa (direta), categoria válida ou Outras Despesas", () => {
    const { rows: out } = buildRows(rows, 0, suggestMapping(rows[0]!), opt("account"));
    expect(toRecord(out[0]!, "account")).toEqual({ type: "expense", description: "Restaurante", amount: 30, date: "2026-03-01", category: "Alimentação", status: "paid", kind: "direta" });
    expect(out[1]!.category).toBe("Outras Despesas");
  });
  it("Cartão Alimentação: só tipo, descrição, valor e data", () => {
    const { rows: out } = buildRows(rows, 0, suggestMapping(rows[0]!), opt("meal"));
    expect(toRecord(out[0]!, "meal")).toEqual({ type: "expense", description: "Restaurante", amount: 30, date: "2026-03-01" });
  });
  it("recusa descrição acima de 200 caracteres", () => {
    const r = [["Data", "Descrição", "Valor"], ["01/03/2026", "x".repeat(201), "-1,00"]];
    expect(buildRows(r, 0, suggestMapping(r[0]!), opt("meal")).rows[0]!.state).toBe("error");
  });
});

describe("módulo de destino", () => {
  it("extrato Flash vai para Cartão Alimentação", () => {
    expect(suggestModule("flash_extrato_08-2026.csv", [], "account")).toBe("meal");
  });
  it("extrato com PIX vai para Minha conta", () => {
    expect(suggestModule("extrato.csv", [["01/03/2026", "PIX recebido", "10,00"]], "meal")).toBe("account");
  });
  it("sem pistas usa o módulo da tela", () => {
    expect(suggestModule("planilha.csv", [["01/03/2026", "Mercado", "10,00"]], "meal")).toBe("meal");
  });
});

describe("extrato Flash (Movimentação, -R$)", () => {
  it("reconhece colunas e valores", () => {
    const rows = [["Data", "Hora", "Movimentação", "Valor", "Meio de Pagamento", "Saldo"], ["28/11/2026", "15:49", "SABOR DO BOLO", "-R$ 20,00", "Cartão", "R$ 421,59"], ["27/11/2026", "16:19", "Depósito transferido", "R$ 606,67", "Depósito", "R$ 732,73"]];
    const m = suggestMapping(rows[0]!);
    expect(m).toMatchObject({ date: 0, description: 2, amount: 3 });
    const { rows: out } = buildRows(rows, detectHeaderRow(rows), m, opt("meal"));
    expect(out.map((r) => [r.type, r.amount])).toEqual([["expense", 20], ["income", 606.67]]);
  });
});

describe("possível duplicado com outro nome", () => {
  it("mesmo dia e valor já lançado à mão vem desmarcado", () => {
    const rows = [["Data", "Movimentação", "Valor"], ["03/07/2026", "SUPRIMAIS SUPERMERCADO Recife BRA", "-R$ 61,29"]];
    const { rows: out } = buildRows(rows, 0, suggestMapping(rows[0]!), opt("meal", [{ date: "2026-07-03", description: "Supermercado Suprimais Tejipió", amount: 61.29 }]));
    expect(out[0]).toMatchObject({ state: "duplicate", selected: false });
  });
});
