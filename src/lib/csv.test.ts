import { describe, expect, it } from "vitest";
import { buildCsv, csvCell } from "./csv";

describe("csvCell", () => {
  it.each(["=SOMA(A1)", "+1", "-2", "@x"])("prefixa apóstrofo em %s", (v) => {
    expect(csvCell(v)).toBe(`"'${v}"`);
  });
  it("mantém texto comum e números", () => {
    expect(csvCell("Mercado")).toBe("Mercado");
    expect(csvCell("12,50")).toBe("12,50");
  });
  it("escapa aspas e ponto e vírgula", () => {
    expect(csvCell('a;"b"')).toBe('"a;""b"""');
  });
  it("monta linhas", () => {
    expect(buildCsv(["A", "B"], [["x", "=1"]])).toBe("A;B\nx;\"'=1\"");
  });
});
