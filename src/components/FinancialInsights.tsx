import { useEffect, useMemo, useRef, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { ArrowDown, ArrowUp, Lightbulb, LoaderCircle, PieChart as PieIcon, Sparkles, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { compareMonths, type FinancialRow } from "@/lib/financial-analysis";
import { analyzeFinances } from "@/lib/financial-analysis.functions";
import { brl, monthLabel } from "@/lib/format";
import { categoryIcon } from "@/lib/category-icons";
import { spendingColor } from "@/lib/expense-categories";
import { CategoryBudget } from "@/components/CategoryBudget";
import { useCategoryBudgets } from "@/hooks/use-category-budgets";

interface Props { transactions: FinancialRow[]; year: number; month: number }
const percentage = (value: number) => `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

export function FinancialInsights({ transactions, year, month }: Props) {
  const comparison = useMemo(() => compareMonths(transactions, year, month), [transactions, year, month]);
  // A changed period or changed amounts remounts the analysis so stale advice never describes new figures.
  return <InsightsContent key={`${year}-${month}-${JSON.stringify(comparison)}`} comparison={comparison} year={year} month={month} />;
}

function InsightsContent({ comparison, year, month }: { comparison: ReturnType<typeof compareMonths>; year: number; month: number }) {
  const analyze = useServerFn(analyzeFinances);
  const { budgets, setBudget } = useCategoryBudgets();
  const [result, setResult] = useState<Awaited<ReturnType<typeof analyzeFinances>> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const alive = useRef(true);
  const pending = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const { current } = comparison;
  const categories = current.categories;
  const active = hovered ?? selected;
  const selectedCategory = categories.find((c) => c.category === active);
  // Tiny slices (< 3%) are drawn as one "Outras categorias" slice; the table still lists every category.
  const OTHERS = "Outras categorias";
  const big = categories.map((c) => ({ ...c, fill: spendingColor(c.category) })).filter((c) => c.percent >= 3);
  const small = categories.filter((c) => c.percent < 3);
  const slices = small.length > 1
    ? [...big, { category: OTHERS, amount: small.reduce((s, c) => s + c.amount, 0), percent: small.reduce((s, c) => s + c.percent, 0), fill: "var(--muted-foreground)" }]
    : categories.map((c) => ({ ...c, fill: spendingColor(c.category) }));
  const smallNames = new Set(small.length > 1 ? small.map((c) => c.category) : []);
  const isDimmed = (name: string) => !!active && active !== name && !(name === OTHERS && smallNames.has(active));
  const activeSlice = slices.find((c) => c.category === active);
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
      <section aria-labelledby="spending-title" className="surface-panel rounded-xl p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 id="spending-title" className="flex items-center gap-2 text-base font-semibold"><PieIcon className="h-5 w-5 text-primary" />Gastos por categoria</h2>
          <span className="text-sm text-muted-foreground">{monthLabel(year, month)}</span>
        </div>
        {current.expenses === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma despesa neste mês.</p> : <>
          <div className="grid min-w-0 items-start gap-6 py-6 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
            <div className="relative mx-auto h-[300px] w-full max-w-[320px] min-w-0" role="img" aria-label={`Despesas por categoria em ${monthLabel(year, month)}, total ${brl(current.expenses)}`}>
              <ClientOnly fallback={<div className="h-[300px]" />}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <defs>
                      {slices.map((c, index) => (
                        <linearGradient key={c.category} id={`spending-slice-${index}`} x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor={c.fill} stopOpacity={0.72} />
                          <stop offset="45%" stopColor={c.fill} />
                          <stop offset="100%" stopColor={c.fill} stopOpacity={0.84} />
                        </linearGradient>
                      ))}
                    </defs>
                    <Pie data={slices} dataKey="amount" nameKey="category" innerRadius={88} outerRadius={122} startAngle={90} endAngle={-270} paddingAngle={2} cornerRadius={3} stroke="var(--background)" strokeWidth={2} isAnimationActive={false} style={{ filter: "drop-shadow(0 10px 10px var(--chart-shadow))" }}
                      onMouseEnter={(_, index) => setHovered(slices[index]?.category ?? null)}
                      onMouseLeave={() => setHovered(null)}
                      onClick={(_, index) => { const name = slices[index]?.category ?? null; setSelected(selected === name ? null : name); }}>
                      {slices.map((c, index) => <Cell key={c.category} fill={`url(#spending-slice-${index})`} opacity={isDimmed(c.category) ? 0.35 : 1} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </ClientOnly>
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-[166px] min-w-0 text-center">
                  <p className="text-xs font-medium text-muted-foreground">Total de despesas</p>
                  <p className="mt-1 break-words text-lg font-semibold tabular-nums">{brl(current.expenses)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{categories.length} categorias</p>
                </div>
              </div>
            </div>
            <div className="min-w-0">
            <p className="mb-3 flex min-h-10 items-center justify-between gap-3 rounded-md bg-muted/60 px-3 py-2 text-sm"><span className="min-w-0 break-words text-muted-foreground">{selectedCategory?.category ?? activeSlice?.category ?? "Distribuição dos gastos"}</span><strong className="shrink-0 tabular-nums">{active ? brl(selectedCategory?.amount ?? activeSlice?.amount ?? 0) : "100%"}</strong></p>
            <div className="grid grid-cols-[minmax(0,1fr)_auto_3rem] gap-x-2 border-b px-2 pb-2 text-[11px] font-medium uppercase text-muted-foreground"><span>Categoria</span><span className="text-right">Valor</span><span className="text-right">%</span></div>
            <ul className="min-w-0 divide-y divide-border/70">
              {categories.map((c) => { const Icon = categoryIcon(c.category, "expense"); return <li key={c.category} className="min-w-0">
                <Button variant="ghost" onClick={() => setSelected(selected === c.category ? null : c.category)} aria-pressed={selected === c.category}
                  className="grid h-auto min-h-12 w-full grid-cols-[minmax(0,1fr)_auto_3rem] gap-x-2 whitespace-normal rounded-md px-2 py-2 text-left font-normal shadow-none aria-pressed:bg-accent">
                  <span className="flex min-w-0 items-center gap-2"><span className="metric-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted"><Icon className="h-4 w-4 text-muted-foreground" /></span><span className="min-w-0 break-words text-sm">{c.category}</span><svg className="h-2 w-2 shrink-0" viewBox="0 0 12 12" aria-hidden><circle cx="6" cy="6" r="6" fill={smallNames.has(c.category) ? "var(--muted-foreground)" : spendingColor(c.category)} /></svg></span>
                  <span className="text-right text-xs font-semibold tabular-nums sm:text-sm">{brl(c.amount)}</span>
                  <span className="text-right text-xs tabular-nums text-muted-foreground">{percentage(c.percent)}</span>
                </Button>
                <CategoryBudget category={c.category} spent={c.amount} limit={budgets[c.category]} onSave={setBudget} />
              </li>; })}
            </ul>
            </div>
          </div>
          {current.scheduled > 0 && <p className="flex items-start gap-2 text-xs text-muted-foreground"><CalendarClock className="h-4 w-4 shrink-0 text-scheduled-foreground" />Inclui {brl(current.scheduled)} em despesas agendadas no mês.</p>}
        </>}
      </section>

      <section aria-labelledby="assistant-title" className="surface-panel rounded-xl p-4 sm:p-6">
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
          <div className="border-l-2 border-primary pl-3"><h3 className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Resumo do mês</h3><p className="break-words text-sm leading-relaxed">{result.advice.summary}</p></div>
          <div>
            <h3 className="mb-1 text-sm font-semibold">O que mudou nos gastos</h3><p className="mb-3 text-xs text-muted-foreground">{monthLabel(year, month)} × {previousLabel}</p>
            {result.comparison.previous.count === 0 ? <p className="text-sm text-muted-foreground">Sem registros em {previousLabel} para comparar.</p> : <ul className="divide-y">
              {result.comparison.changes.map((change) => <li key={change.category} className="flex min-w-0 flex-col items-start gap-1 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                <span className="min-w-0 break-words">{change.category}</span>
                <span className={`flex min-w-0 max-w-full flex-wrap items-center gap-1 break-words text-xs sm:justify-end ${change.difference > 0 ? "text-expense" : change.difference < 0 ? "text-income" : "text-muted-foreground"}`}>
                  {change.difference > 0 ? <ArrowUp className="h-3 w-3" /> : change.difference < 0 ? <ArrowDown className="h-3 w-3" /> : null}
                  {change.difference === 0 ? "Sem mudança" : `${brl(Math.abs(change.difference))} ${change.difference > 0 ? "a mais" : "a menos"}`}
                  {change.percent !== null && change.difference !== 0 && <span>({percentage(Math.abs(change.percent))})</span>}
                  {change.percent === null && change.current > 0 && <span className="w-full text-muted-foreground sm:w-auto">Sem gasto registrado antes</span>}
                </span>
              </li>)}
            </ul>}
          </div>
          <div className="space-y-4 border-t pt-4">
            <h3 className="text-sm font-semibold">Ações para economizar</h3>
            {result.advice.tips.map((tip, index) => <div key={index} className="flex items-start gap-3">
              <span className="metric-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent"><Lightbulb className="h-4 w-4 text-primary" /></span>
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