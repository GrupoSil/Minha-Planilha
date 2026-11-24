import { useEffect, useMemo, useRef, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { ArrowDown, ArrowUp, Lightbulb, LoaderCircle, PieChart as PieIcon, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { compareMonths, type FinancialRow } from "@/lib/financial-analysis";
import { analyzeFinances } from "@/lib/financial-analysis.functions";
import { brl, monthLabel } from "@/lib/format";

interface Props { transactions: FinancialRow[]; year: number; month: number }
const percentage = (value: number) => `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

export function FinancialInsights({ transactions, year, month }: Props) {
  const comparison = useMemo(() => compareMonths(transactions, year, month), [transactions, year, month]);
  // A changed period or changed amounts remounts the analysis so stale advice never describes new figures.
  return <InsightsContent key={`${year}-${month}-${JSON.stringify(comparison)}`} comparison={comparison} year={year} month={month} />;
}

function InsightsContent({ comparison, year, month }: { comparison: ReturnType<typeof compareMonths>; year: number; month: number }) {
  const analyze = useServerFn(analyzeFinances);
  const [result, setResult] = useState<Awaited<ReturnType<typeof analyzeFinances>> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const alive = useRef(true);
  const pending = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const { current } = comparison;
  const categories = current.categories;
  const selectedCategory = categories.find((c) => c.category === selected);
  const previousLabel = monthLabel(month === 0 ? year - 1 : year, month === 0 ? 11 : month - 1);
  async function handleAnalyze() {
    if (pending.current || current.expenses === 0) return;
    pending.current = true;
    setLoading(true);
    setError("");
    try {
      const response = await analyze({ data: { year, month } });
      if (alive.current) setResult(response);
    } catch (cause) {
      if (alive.current) setError(cause instanceof Error ? cause.message : "Não foi possível analisar agora. Tente mais tarde.");
    } finally {
      pending.current = false;
      if (alive.current) setLoading(false);
    }
  }

  return (
    <div className="min-w-0 space-y-6">
      <section aria-labelledby="spending-title" className="border-t pt-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 id="spending-title" className="flex items-center gap-2 text-base font-semibold"><PieIcon className="h-5 w-5 text-primary" />Gastos por categoria</h2>
          <span className="text-sm text-muted-foreground">{monthLabel(year, month)}</span>
        </div>
        {current.expenses === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma despesa neste mês.</p> : <>
          <div className="grid min-w-0 items-center gap-4 py-4 md:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
            <div className="relative h-[280px] min-w-0" role="img" aria-label={`Despesas por categoria em ${monthLabel(year, month)}, total ${brl(current.expenses)}`}>
              <ClientOnly fallback={<div className="h-[280px]" />}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categories} dataKey="amount" nameKey="category" innerRadius="57%" outerRadius="90%" paddingAngle={categories.length > 1 ? 2 : 0} stroke="var(--background)" strokeWidth={2} isAnimationActive={false}
                      onMouseEnter={(_, index) => setSelected(categories[index]?.category ?? null)}
                      onMouseLeave={() => setSelected(null)}
                      onClick={(_, index) => setSelected(categories[index]?.category ?? null)}>
                      {categories.map((c, index) => <Cell key={c.category} fill={`var(--spending-${index % 16 + 1})`} opacity={selected && selected !== c.category ? 0.4 : 1} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </ClientOnly>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-16 text-center">
                <span className="max-w-full break-words text-xs text-muted-foreground">{selectedCategory?.category ?? "Total de despesas"}</span>
                <strong className="mt-1 text-lg">{brl(selectedCategory?.amount ?? current.expenses)}</strong>
                {selectedCategory && <span className="text-xs text-muted-foreground">{percentage(selectedCategory.percent)}</span>}
              </div>
            </div>
            <ul className="grid min-w-0 gap-x-5 gap-y-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
              {categories.map((c, index) => <li key={c.category} className="min-w-0">
                <Button variant="ghost" onClick={() => setSelected(selected === c.category ? null : c.category)} aria-pressed={selected === c.category}
                  className="h-auto w-full justify-start whitespace-normal px-2 py-2 text-left font-normal">
                  <svg className="h-3 w-3 shrink-0" viewBox="0 0 12 12" aria-hidden><circle cx="6" cy="6" r="5" fill={`var(--spending-${index % 16 + 1})`} /></svg>
                  <span className="min-w-0 flex-1 break-words text-xs">{c.category}</span>
                  <span className="shrink-0 text-right text-xs"><span className="block font-semibold">{brl(c.amount)}</span><span className="text-muted-foreground">{percentage(c.percent)}</span></span>
                </Button>
              </li>)}
            </ul>
          </div>
          {current.scheduled > 0 && <p className="text-xs text-muted-foreground">Inclui {brl(current.scheduled)} em despesas agendadas.</p>}
        </>}
      </section>

      <section aria-labelledby="assistant-title" className="border-t pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="assistant-title" className="flex items-center gap-2 text-base font-semibold"><Sparkles className="h-5 w-5 text-primary" />Assistente financeira</h2>
          <Button onClick={handleAnalyze} disabled={loading || current.expenses === 0} className="max-w-full text-xs sm:text-sm">
            {loading ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <Sparkles />}
            {loading ? "Analisando…" : result ? "Atualizar análise" : "Analisar meus gastos"}
          </Button>
        </div>
        {current.expenses === 0 && <p className="py-5 text-sm text-muted-foreground">Nenhuma despesa neste mês para analisar.</p>}
        {loading && <p role="status" className="py-5 text-sm text-muted-foreground">Preparando sua análise de {monthLabel(year, month)}…</p>}
        {error && <p role="alert" className="mt-4 break-words text-sm text-destructive">{error}</p>}
        {result && <div className="mt-5 space-y-5" aria-live="polite">
          <p className="break-words text-sm leading-relaxed">{result.advice.summary}</p>
          <div>
            <h3 className="mb-3 text-sm font-semibold">{monthLabel(year, month)} × {previousLabel}</h3>
            {result.comparison.previous.count === 0 ? <p className="text-sm text-muted-foreground">Sem registros em {previousLabel} para comparar.</p> : <ul className="divide-y">
              {result.comparison.changes.map((change) => <li key={change.category} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span className="min-w-0 break-words">{change.category}</span>
                <span className={`flex flex-wrap items-center justify-end gap-1 text-xs ${change.difference > 0 ? "text-expense" : change.difference < 0 ? "text-income" : "text-muted-foreground"}`}>
                  {change.difference > 0 ? <ArrowUp className="h-3 w-3" /> : change.difference < 0 ? <ArrowDown className="h-3 w-3" /> : null}
                  {change.difference === 0 ? "Sem mudança" : `${brl(Math.abs(change.difference))} ${change.difference > 0 ? "a mais" : "a menos"}`}
                  {change.percent !== null && change.difference !== 0 && <span>({percentage(Math.abs(change.percent))})</span>}
                  {change.percent === null && change.current > 0 && <span>· Sem gasto registrado antes</span>}
                </span>
              </li>)}
            </ul>}
          </div>
          <div className="space-y-4">
            {result.advice.tips.map((tip, index) => <div key={index} className="flex items-start gap-3">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0"><h3 className="break-words text-sm font-semibold">{tip.title}</h3><p className="mt-1 break-words text-sm leading-relaxed text-muted-foreground">{tip.text}</p></div>
            </div>)}
          </div>
          {result.advice.caution && <p className="border-l-2 border-primary pl-3 text-sm text-muted-foreground">{result.advice.caution}</p>}
          <p className="text-xs text-muted-foreground">Orientações gerais, com base nos lançamentos cadastrados.</p>
        </div>}
      </section>
    </div>
  );
}