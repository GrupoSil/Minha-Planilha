import { z } from "zod";

/** Regras de leitura de extratos (CSV/Excel). Tudo roda no navegador; o arquivo é dado não confiável. */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_ROWS = 2000;
export const BATCH_SIZE = 500;

export type ImportModule = "account" | "meal";
export type Cell = string;
export interface Mapping {
  date: number | null;
  description: number | null;
  amount: number | null;
  debit: number | null;
  credit: number | null;
  dc: number | null;
  category: number | null;
}
export type RowState = "valid" | "error" | "duplicate" | "ignored";
export interface ImportRow {
  line: number; // linha no arquivo (1 = primeira)
  state: RowState;
  reason?: string;
  selected: boolean;
  type: "income" | "expense";
  description: string;
  amount: number | null;
  date: string | null;
  category: string;
  status: "paid" | "scheduled";
}
export interface Existing { date: string; description: string; amount: number }

const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/\s+/g, " ");

/** dd/mm/aaaa, dd/mm/aa, aaaa-mm-dd (e número serial do Excel). Retorna aaaa-mm-dd ou null. */
export function parseBrDate(raw: string): string | null {
  const s = raw.trim();
  let y: number, m: number, d: number;
  let r = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(s);
  if (r) {
    d = +r[1]; m = +r[2]; y = +r[3];
    if (r[3].length === 2) y += y >= 70 ? 1900 : 2000;
  } else if ((r = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/.exec(s))) {
    y = +r[1]; m = +r[2]; d = +r[3];
  } else return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  if (y < 1990 || y > 2100) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** "1.234,56", "R$ 1.234,56", "-50,00", "(50,00)", "50,00 D", "50,00 C". Retorna valor com sinal (saída negativa) ou null. */
export function parseBrAmount(raw: string): number | null {
  let s = raw.trim().toUpperCase();
  if (!s) return null;
  let sign = 1;
  const dc = /\s*([DC])$/.exec(s);
  if (dc) { if (dc[1] === "D") sign = -1; s = s.slice(0, dc.index); }
  if (/^\(.*\)$/.test(s)) { sign = -1; s = s.slice(1, -1); }
  s = s.replace(/R\$/g, "").replace(/\s/g, "");
  if (s.startsWith("-")) { sign = -sign; s = s.slice(1); }
  else if (s.endsWith("-")) { sign = -sign; s = s.slice(0, -1); }
  else if (s.startsWith("+")) s = s.slice(1);
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return Math.round(sign * n * 100) / 100;
}

const HEADER_WORDS: Record<keyof Mapping, string[]> = {
  date: ["data", "dt", "date", "data lancamento", "data mov", "vencimento"],
  description: ["descricao", "historico", "lancamento", "estabelecimento", "detalhe", "memo", "description", "favorecido", "movimentacao", "movimento", "transacao"],
  amount: ["valor", "valor (r$)", "amount", "montante", "quantia"],
  debit: ["debito", "saida", "saidas", "debitos"],
  credit: ["credito", "entrada", "entradas", "creditos"],
  dc: ["d/c", "c/d", "tipo", "natureza", "dc"],
  category: ["categoria", "category", "classificacao"],
};

function headerScore(row: Cell[]): number {
  let score = 0;
  for (const c of row) {
    const n = norm(c);
    if (!n) continue;
    if (Object.values(HEADER_WORDS).some((ws) => ws.some((w) => n === w || n.startsWith(w + " ")))) score++;
  }
  return score;
}

/** Linha de cabeçalho: a primeira das 30 iniciais com mais nomes de coluna conhecidos (0 se nenhuma). */
export function detectHeaderRow(rows: Cell[][]): number {
  let best = 0, bestScore = 0;
  rows.slice(0, 30).forEach((r, i) => {
    const sc = headerScore(r);
    if (sc > bestScore) { best = i; bestScore = sc; }
  });
  return best;
}

export function suggestMapping(header: Cell[]): Mapping {
  const m: Mapping = { date: null, description: null, amount: null, debit: null, credit: null, dc: null, category: null };
  const keys = Object.keys(HEADER_WORDS) as (keyof Mapping)[];
  header.forEach((c, i) => {
    const n = norm(c);
    if (!n) return;
    for (const k of keys) {
      if (m[k] !== null) continue;
      if (HEADER_WORDS[k].some((w) => n === w || n.startsWith(w + " "))) { m[k] = i; return; }
    }
  });
  return m;
}

const IGNORE_RE = /^(saldo|total|sdo|s a l d o|subtotal)\b|saldo (anterior|do dia|final|atual|disponivel)/;

export const rowSchema = z.object({
  type: z.enum(["income", "expense"]),
  description: z.string().trim().min(1, "Descrição vazia").max(200, "Descrição acima de 200 caracteres"),
  amount: z.number().positive("Valor deve ser maior que zero"),
  date: z.string().refine((d) => parseBrDate(d) === d, "Data inválida"),
});

const dupKey = (date: string, description: string, amount: number) =>
  `${date}|${norm(description)}|${Math.round(amount * 100)}`;

export interface BuildOptions {
  module: ImportModule;
  existing: Existing[];
  expenseCategories: string[];
  incomeCategories: string[];
}

export function matchCategory(raw: string, options: string[]): string | null {
  const n = norm(raw);
  return n ? options.find((o) => norm(o) === n) ?? null : null;
}

export function defaultCategory(type: "income" | "expense") {
  return type === "income" ? "Outras Receitas" : "Outras Despesas";
}

/** Converte as linhas abaixo do cabeçalho em lançamentos de prévia. */
export function buildRows(rows: Cell[][], headerIdx: number, map: Mapping, opt: BuildOptions): { rows: ImportRow[]; fileRepeats: number } {
  const header = (rows[headerIdx] ?? []).map(norm).join("|");
  const existing = new Set(opt.existing.map((e) => dupKey(e.date, e.description, e.amount)));
  // Mesmo dia e valor com descrição diferente (lançado à mão com outro nome) também é suspeito
  const sameDayAmount = new Map(opt.existing.map((e) => [`${e.date}|${Math.round(e.amount * 100)}`, e.description] as const));
  const seen = new Set<string>();
  let fileRepeats = 0;
  const out: ImportRow[] = [];
  const get = (r: Cell[], i: number | null) => (i === null ? "" : (r[i] ?? "").trim());

  rows.slice(headerIdx + 1).forEach((r, k) => {
    const line = headerIdx + 2 + k;
    const description = get(r, map.description).replace(/\s+/g, " ");
    const dateRaw = get(r, map.date);
    const base: ImportRow = {
      line, state: "valid", selected: true, type: "expense", description, amount: null, date: null,
      category: "", status: "paid",
    };
    if (r.every((c) => !String(c ?? "").trim())) return; // linha vazia: não conta
    if (r.map(norm).join("|") === header || IGNORE_RE.test(norm(description)) || (!dateRaw && IGNORE_RE.test(norm(r.join(" "))))) {
      out.push({ ...base, state: "ignored", selected: false, reason: "Linha de saldo, total ou cabeçalho" });
      return;
    }
    // Valor com sinal
    let signed: number | null = null;
    if (map.debit !== null || map.credit !== null) {
      const d = parseBrAmount(get(r, map.debit)), c = parseBrAmount(get(r, map.credit));
      if (c && Math.abs(c) > 0) signed = Math.abs(c);
      else if (d && Math.abs(d) > 0) signed = -Math.abs(d);
    }
    if (signed === null && map.amount !== null) {
      signed = parseBrAmount(get(r, map.amount));
      const dc = norm(get(r, map.dc));
      if (signed !== null && map.dc !== null && dc) {
        if (/^(d|debito|saida)/.test(dc)) signed = -Math.abs(signed);
        else if (/^(c|credito|entrada)/.test(dc)) signed = Math.abs(signed);
      }
    }
    const type: "income" | "expense" = signed !== null && signed > 0 ? "income" : "expense";
    const amount = signed === null ? null : Math.abs(signed);
    const date = parseBrDate(dateRaw);
    let category = defaultCategory(type);
    if (opt.module === "account" && map.category !== null) {
      category = matchCategory(get(r, map.category), type === "income" ? opt.incomeCategories : opt.expenseCategories) ?? category;
    }
    const row: ImportRow = { ...base, type, amount, date, category: opt.module === "account" ? category : "" };
    if (!date && amount === null && !description) {
      out.push({ ...row, state: "ignored", selected: false, reason: "Linha sem dados de lançamento" });
      return;
    }
    const v = rowSchema.safeParse({ type, description, amount: amount ?? 0, date: date ?? "" });
    if (!v.success) {
      out.push({ ...row, state: "error", selected: false, reason: v.error.issues[0]?.message ?? "Linha inválida" });
      return;
    }
    const key = dupKey(date!, description, amount!);
    if (existing.has(key)) {
      out.push({ ...row, state: "duplicate", selected: false, reason: "Já existe lançamento igual neste módulo" });
    } else if (sameDayAmount.has(`${date}|${Math.round(amount! * 100)}`)) {
      out.push({ ...row, state: "duplicate", selected: false, reason: `Possível duplicado: mesmo dia e valor de "${sameDayAmount.get(`${date}|${Math.round(amount! * 100)}`)}". Marque se for outro lançamento` });
    } else if (seen.has(key)) {
      fileRepeats++;
      out.push({ ...row, state: "duplicate", selected: false, reason: "Repetida no arquivo. Marque se for um lançamento de verdade" });
    } else out.push(row);
    seen.add(key);
  });
  return { rows: out, fileRepeats };
}

/** Revalida uma linha depois de editada na prévia. */
export function revalidate(row: ImportRow): ImportRow {
  if (row.state === "ignored" || row.state === "duplicate") return row;
  const v = rowSchema.safeParse({ type: row.type, description: row.description, amount: row.amount ?? 0, date: row.date ?? "" });
  return v.success
    ? { ...row, state: "valid", reason: undefined }
    : { ...row, state: "error", selected: false, reason: v.error.issues[0]?.message ?? "Linha inválida" };
}

/** Monta o lançamento a gravar conforme o módulo; nunca carrega user_id do arquivo. */
export function toRecord(row: ImportRow, module: ImportModule) {
  const v = rowSchema.parse({ type: row.type, description: row.description, amount: row.amount, date: row.date });
  if (module === "meal") return { type: v.type, description: v.description, amount: v.amount, date: v.date };
  return {
    ...v,
    category: row.category || defaultCategory(v.type),
    ...(v.type === "expense" ? { status: row.status, kind: "direta" as const } : {}),
  };
}

export function counts(rows: ImportRow[]) {
  return {
    read: rows.length,
    valid: rows.filter((r) => r.state === "valid").length,
    error: rows.filter((r) => r.state === "error").length,
    duplicate: rows.filter((r) => r.state === "duplicate").length,
    ignored: rows.filter((r) => r.state === "ignored").length,
  };
}

/* ---------- CSV ---------- */

/** UTF-8 quando válido; senão Windows-1252. */
export function decodeText(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes).replace(/^\uFEFF/, "");
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export function detectDelimiter(text: string): string {
  const lines = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 20);
  let best = ";", bestScore = -1;
  for (const d of [";", ",", "\t"]) {
    const n = lines.map((l) => splitCsvLine(l, d).length);
    const score = n.filter((x) => x > 1).length * 10 + Math.max(0, ...n);
    if (score > bestScore) { best = d; bestScore = score; }
  }
  return best;
}

function splitCsvLine(line: string, d: string) {
  return parseCsv(line, d)[0] ?? [];
}

export function parseCsv(text: string, d: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"' && cell === "") q = true;
    else if (ch === d) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); out.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); out.push(row); }
  return out;
}

const MEAL_HINTS = /\b(flash|alelo|sodexo|pluxee|ticket|caju|swile|vr|va|ben|vale|alimentacao|refeicao|beneficio)\b/;

/** Sugere o módulo de destino pelo nome do arquivo e pelo conteúdo (cartões de benefício → Cartão Alimentação). */
export function suggestModule(fileName: string, rows: Cell[][], fallback: ImportModule): ImportModule {
  const name = norm(fileName.replace(/[_.-]+/g, " "));
  if (MEAL_HINTS.test(name)) return "meal";
  const text = norm(rows.slice(0, 40).map((r) => r.join(" ")).join(" "));
  if (/(vale|cartao) (alimentacao|refeicao)|beneficio (flash|alelo|caju|vr)|\bflash\b|\balelo\b|\bpluxee\b|\bsodexo\b/.test(text)) return "meal";
  if (/\b(pix|ted|doc|boleto|tarifa|salario|transferencia enviada)\b/.test(text)) return "account";
  return fallback;
}
