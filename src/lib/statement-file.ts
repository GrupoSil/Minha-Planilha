import { MAX_FILE_BYTES, MAX_ROWS, decodeText, detectDelimiter, parseCsv } from "./statement-import";

export interface Sheet { name: string; rows: string[][] }

/** Lê CSV/XLSX/XLS só no navegador e devolve apenas valores em texto (fórmulas e macros nunca são executadas). */
export async function readStatementFile(file: File): Promise<Sheet[]> {
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  if (!["csv", "xlsx", "xls"].includes(ext)) throw new Error("Use um arquivo .csv, .xlsx ou .xls.");
  if (file.size > MAX_FILE_BYTES) throw new Error("O arquivo passa de 5 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  let sheets: Sheet[];
  if (ext === "csv") {
    const text = decodeText(bytes);
    sheets = [{ name: "CSV", rows: parseCsv(text, detectDelimiter(text)) }];
  } else {
    const XLSX = await import("xlsx");
    // cellFormula/bookVBA desligados: lê apenas os valores calculados guardados no arquivo
    const wb = XLSX.read(bytes, { type: "array", cellFormula: false, cellHTML: false, bookVBA: false, cellDates: true, sheetRows: MAX_ROWS + 50 });
    sheets = wb.SheetNames.map((name) => {
      const ws = wb.Sheets[name];
      const raw = ws ? XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true, defval: "", blankrows: false }) : [];
      return { name, rows: raw.map((r) => r.map(cellText)) };
    });
  }
  for (const s of sheets) {
    const filled = s.rows.filter((r) => r.some((c) => c.trim()));
    if (filled.length > MAX_ROWS + 30) throw new Error(`O arquivo passa de ${MAX_ROWS} linhas.`);
  }
  return sheets;
}

function cellText(v: unknown): string {
  if (v instanceof Date) {
    // Datas do Excel chegam no fuso local do navegador
    return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, "0")}-${String(v.getDate()).padStart(2, "0")}`;
  }
  if (typeof v === "number") return String(v).replace(".", ",");
  return v == null ? "" : String(v);
}
