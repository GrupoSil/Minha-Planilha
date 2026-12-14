import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from "react";
import { LoaderCircle, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { readStatementFile, type Sheet } from "@/lib/statement-file";
import {
  BATCH_SIZE, buildRows, suggestModule, counts, defaultCategory, detectHeaderRow, revalidate, suggestMapping, toRecord,
  type Existing, type ImportModule, type ImportRow, type Mapping,
} from "@/lib/statement-import";

export type ImportRecord = ReturnType<typeof toRecord>;

const FIELDS: { key: keyof Mapping; label: string; accountOnly?: boolean }[] = [
  { key: "date", label: "Data" },
  { key: "description", label: "Descrição / Histórico" },
  { key: "amount", label: "Valor" },
  { key: "debit", label: "Débito (saída)" },
  { key: "credit", label: "Crédito (entrada)" },
  { key: "dc", label: "Coluna D/C" },
  { key: "category", label: "Categoria", accountOnly: true },
];

const STATE_LABEL: Record<ImportRow["state"], string> = { valid: "Válida", error: "Com erro", duplicate: "Duplicada", ignored: "Ignorada" };
const selectCls = "control-inset h-8 w-full rounded-md border border-input bg-card px-2 text-sm outline-none transition-[border-color,box-shadow] focus:border-primary focus:ring-3 focus:ring-ring/20";

export interface ImportTarget {
  existing: Existing[];
  expenseCategories: string[];
  incomeCategories: string[];
  onSave: (records: ImportRecord[]) => Promise<void>;
}
export interface StatementImportHandle { pick: () => void }
const MODULE_LABEL: Record<ImportModule, string> = { account: "Minha conta", meal: "Cartão Alimentação" };

export const StatementImport = forwardRef<StatementImportHandle, {
  defaultModule: ImportModule;
  targets: Record<ImportModule, ImportTarget>;
  onBusy?: (busy: boolean) => void;
}>(function StatementImport({ defaultModule, targets, onBusy }, ref) {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoadingState] = useState(false);
  const setLoading = (b: boolean) => { setLoadingState(b); onBusy?.(b); };
  const [module, setModule] = useState<ImportModule>(defaultModule);
  useImperativeHandle(ref, () => ({ pick: () => input.current?.click() }));
  const [fileName, setFileName] = useState("");
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [headerIdx, setHeaderIdx] = useState(0);
  const [mapping, setMapping] = useState<Mapping | null>(null);
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [fileRepeats, setFileRepeats] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savedLines, setSavedLines] = useState<Set<number>>(new Set());
  const [summary, setSummary] = useState<string | null>(null);

  const isAccount = module === "account";
  const sheetRows = sheets[sheetIdx]?.rows ?? [];
  const header = sheetRows[headerIdx] ?? [];
  const target = targets[module];

  function rebuild(r: string[][], h: number, m: Mapping, mod: ImportModule = module) {
    const t = targets[mod];
    const res = buildRows(r, h, m, { module: mod, existing: t.existing, expenseCategories: t.expenseCategories, incomeCategories: t.incomeCategories });
    setRows(res.rows);
    setFileRepeats(res.fileRepeats);
    setSavedLines(new Set());
    setSummary(null);
  }
  function loadSheet(all: Sheet[], idx: number, mod: ImportModule = module) {
    const r = all[idx]?.rows ?? [];
    const h = detectHeaderRow(r);
    const m = suggestMapping(r[h] ?? []);
    if (mod !== "account") m.category = null;
    setSheetIdx(idx); setHeaderIdx(h); setMapping(m);
    rebuild(r, h, m, mod);
  }

  async function pick(file: File) {
    setLoading(true);
    try {
      const all = await readStatementFile(file);
      if (!all.length) throw new Error("O arquivo não tem abas com dados.");
      setFileName(file.name);
      setSheets(all);
      const mod = suggestModule(file.name, all[0]?.rows ?? [], defaultModule);
      setModule(mod);
      loadSheet(all, 0, mod);
      setOpen(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível ler o arquivo.");
    } finally {
      setLoading(false);
      if (input.current) input.current.value = "";
    }
  }

  function edit(i: number, patch: Partial<ImportRow>) {
    setRows((prev) => prev.map((r, k) => {
      if (k !== i) return r;
      let next = { ...r, ...patch };
      if (patch.type && isAccount) next.category = defaultCategory(patch.type);
      if (patch.selected === undefined) next = revalidate(next);
      return next;
    }));
  }

  const c = counts(rows);
  const toImport = useMemo(() => rows.filter((r) => r.selected && r.state !== "error" && r.state !== "ignored" && !savedLines.has(r.line)), [rows, savedLines]);

  async function save() {
    setSaving(true);
    let saved = 0; let failedFrom: number | null = null;
    const done = new Set(savedLines);
    for (let i = 0; i < toImport.length; i += BATCH_SIZE) {
      const batch = toImport.slice(i, i + BATCH_SIZE);
      try {
        await target.onSave(batch.map((r) => toRecord(r, module)));
        batch.forEach((r) => done.add(r.line));
        saved += batch.length;
      } catch {
        failedFrom = i;
        break;
      }
    }
    setSavedLines(done);
    setSaving(false);
    const notSaved = toImport.length - saved;
    if (failedFrom !== null) {
      const lines = toImport.slice(failedFrom).map((r) => r.line);
      setSummary(`${saved} salvos. ${notSaved} não foram salvos (linhas ${lines.slice(0, 10).join(", ")}${lines.length > 10 ? "…" : ""}). Clique de novo para tentar só os que faltam.`);
      toast.error("Parte dos lançamentos não foi salva.");
      return;
    }
    toast.success(`${saved} lançamentos importados.`);
    setSummary(`Importados: ${done.size}. Ignorados: ${c.ignored}. Com erro: ${c.error}. Duplicados não importados: ${rows.filter((r) => r.state === "duplicate" && !done.has(r.line)).length}.`);
  }

  return (
    <>
      <input ref={input} type="file" className="hidden" aria-label="Planilha de extrato"
        accept=".csv,.xlsx,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) void pick(f); }} />

      <Dialog open={open} onOpenChange={(o) => { if (!saving) setOpen(o); }}>
        <DialogContent className="flex max-h-[92vh] max-w-6xl flex-col gap-3 overflow-hidden">
          <DialogHeader>
            <DialogTitle>Importar planilha</DialogTitle>
            <DialogDescription className="break-all">{fileName} — confira as linhas antes de salvar. Nada é gravado até você confirmar.</DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
            <div className="grid gap-2 sm:grid-cols-4">
              <div className="space-y-1">
                <Label htmlFor="imp-module">Importar para</Label>
                <select id="imp-module" className={selectCls} value={module} disabled={savedLines.size > 0}
                  onChange={(e) => { const mod = e.target.value as ImportModule; setModule(mod); loadSheet(sheets, sheetIdx, mod); }}>
                  {(Object.keys(MODULE_LABEL) as ImportModule[]).map((k) => <option key={k} value={k}>{MODULE_LABEL[k]}</option>)}
                </select>
                <p className="text-xs text-muted-foreground">Sugerido pelo arquivo. Duplicados são conferidos neste módulo.</p>
              </div>
              {sheets.length > 1 && (
                <div className="space-y-1">
                  <Label htmlFor="imp-sheet">Aba</Label>
                  <select id="imp-sheet" className={selectCls} value={sheetIdx} onChange={(e) => loadSheet(sheets, Number(e.target.value))}>
                    {sheets.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}
                  </select>
                </div>
              )}
              <div className="space-y-1">
                <Label htmlFor="imp-header">Linha do cabeçalho</Label>
                <Input id="imp-header" type="number" min={1} max={Math.max(1, sheetRows.length)} className="h-8" value={headerIdx + 1}
                  onChange={(e) => {
                    const h = Math.min(Math.max(0, Number(e.target.value) - 1), Math.max(0, sheetRows.length - 1));
                    const m = suggestMapping(sheetRows[h] ?? []);
                    if (!isAccount) m.category = null;
                    setHeaderIdx(h); setMapping(m); rebuild(sheetRows, h, m);
                  }} />
              </div>
            </div>

            {mapping && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {FIELDS.filter((f) => isAccount || !f.accountOnly).map((f) => (
                  <div key={f.key} className="min-w-0 space-y-1">
                    <Label htmlFor={`imp-${f.key}`} className="text-xs">{f.label}</Label>
                    <select id={`imp-${f.key}`} className={selectCls} value={mapping[f.key] ?? ""}
                      onChange={(e) => {
                        const m = { ...mapping, [f.key]: e.target.value === "" ? null : Number(e.target.value) };
                        setMapping(m); rebuild(sheetRows, headerIdx, m);
                      }}>
                      <option value="">— não usar —</option>
                      {header.map((h, i) => <option key={i} value={i}>{h.trim() || `Coluna ${i + 1}`}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2 text-xs">
              {[["Lidas", c.read], ["Válidas", c.valid], ["Com erro", c.error], ["Duplicadas", c.duplicate], ["Ignoradas", c.ignored]].map(([l, n]) => (
                <span key={l} className="rounded-full border border-border/70 bg-muted px-2.5 py-1 font-medium shadow-control">{l}: {n}</span>
              ))}
            </div>

            {fileRepeats > 0 && (
              <p className="flex items-start gap-2 rounded-md border border-warning/25 bg-warning/10 p-2 text-xs">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                {fileRepeats} linha(s) aparecem repetidas no próprio arquivo e vieram desmarcadas. Se forem lançamentos de verdade (ex.: duas compras iguais no mesmo dia), marque-as.
              </p>
            )}

            <div className="control-inset overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="bg-muted/60 text-xs text-muted-foreground">
                  <tr>
                    <th className="p-2 text-left">✓</th><th className="p-2 text-left">Linha</th><th className="p-2 text-left">Data</th>
                    <th className="p-2 text-left">Descrição</th><th className="p-2 text-left">Tipo</th>
                    {isAccount && <th className="p-2 text-left">Categoria</th>}
                    {isAccount && <th className="p-2 text-left">Status</th>}
                    <th className="p-2 text-left">Valor</th><th className="p-2 text-left">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => {
                    const done = savedLines.has(r.line);
                    const locked = done || r.state === "ignored";
                    return (
                      <tr key={r.line} className={`border-t ${r.state === "ignored" ? "opacity-50" : ""}`}>
                        <td className="p-2"><input type="checkbox" aria-label={`Importar linha ${r.line}`} checked={r.selected && !done} disabled={locked || r.state === "error"}
                          onChange={(e) => edit(i, { selected: e.target.checked })} /></td>
                        <td className="p-2 text-xs text-muted-foreground">{r.line}</td>
                        <td className="p-2"><input type="date" className={selectCls} value={r.date ?? ""} disabled={locked}
                          onChange={(e) => edit(i, { date: e.target.value || null })} /></td>
                        <td className="p-2"><input className={`${selectCls} min-w-[180px]`} value={r.description} maxLength={250} disabled={locked}
                          onChange={(e) => edit(i, { description: e.target.value })} /></td>
                        <td className="p-2"><select className={selectCls} value={r.type} disabled={locked}
                          onChange={(e) => edit(i, { type: e.target.value as ImportRow["type"] })}>
                          <option value="income">Receita</option><option value="expense">Despesa</option></select></td>
                        {isAccount && <td className="p-2"><select className={`${selectCls} min-w-[150px]`} value={r.category} disabled={locked}
                          onChange={(e) => edit(i, { category: e.target.value })}>
                          {(r.type === "income" ? target.incomeCategories : target.expenseCategories).map((o) => <option key={o}>{o}</option>)}</select></td>}
                        {isAccount && <td className="p-2">{r.type === "expense" ? <select className={selectCls} value={r.status} disabled={locked}
                          onChange={(e) => edit(i, { status: e.target.value as ImportRow["status"] })}>
                          <option value="paid">Paga</option><option value="scheduled">Agendada</option></select> : "—"}</td>}
                        <td className="p-2"><input type="number" step="0.01" min="0" className={`${selectCls} w-28`} value={r.amount ?? ""} disabled={locked}
                          onChange={(e) => edit(i, { amount: e.target.value === "" ? null : Number(e.target.value) })} /></td>
                        <td className="p-2 text-xs">
                          <span className="font-medium">{done ? "Salva" : STATE_LABEL[r.state]}</span>
                          {r.reason && !done && <span className="block text-muted-foreground">{r.reason}</span>}
                        </td>
                      </tr>
                    );
                  })}
                  {rows.length === 0 && <tr><td colSpan={9} className="p-4 text-center text-muted-foreground">Nenhuma linha abaixo do cabeçalho.</td></tr>}
                </tbody>
              </table>
            </div>
            {summary && <p className="rounded-md bg-primary/10 p-2 text-sm">{summary}</p>}
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
            <Button variant="outline" disabled={saving} onClick={() => setOpen(false)}>{summary ? "Fechar" : "Cancelar"}</Button>
            <Button disabled={saving || toImport.length === 0} onClick={save}>
              {saving && <LoaderCircle className="mr-1 h-4 w-4 animate-spin motion-reduce:animate-none" />}
              Importar {toImport.length} lançamentos
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
});
