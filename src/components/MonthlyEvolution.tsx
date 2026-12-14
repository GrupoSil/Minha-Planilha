import { useMemo } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3 } from "lucide-react";
import { monthlyEvolution, type BalanceRow } from "@/lib/balance";
import { brl } from "@/lib/format";

const short = (y: number, m: number) => {
  const n = new Date(y, m, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
  return `${n.charAt(0).toUpperCase()}${n.slice(1)}/${String(y).slice(2)}`;
};

/** Receitas x despesas dos 6 meses até o mês escolhido. */
export function MonthlyEvolution({ transactions, year, month }: { transactions: BalanceRow[]; year: number; month: number }) {
  const data = useMemo(
    () => monthlyEvolution(transactions, year, month).map((d) => ({ ...d, label: short(d.year, d.month) })),
    [transactions, year, month],
  );
  return (
    <section aria-labelledby="evolution-title" className="surface-panel min-w-0 rounded-xl p-4 sm:p-6">
      <h2 id="evolution-title" className="mb-1 flex items-center gap-2 text-base font-semibold">
        <BarChart3 className="h-5 w-5 text-primary" />Evolução mensal
      </h2>
      <p className="mb-3 text-xs text-muted-foreground">Receitas e despesas dos últimos 6 meses, incluindo agendadas.</p>
      <div className="h-[260px] w-full min-w-0">
        <ClientOnly fallback={null}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
              <defs>
                {(["income", "expense"] as const).map((key) => (
                  <linearGradient key={key} id={`evolution-${key}`} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={`var(--${key})`} stopOpacity={0.68} />
                    <stop offset="42%" stopColor={`var(--${key})`} />
                    <stop offset="100%" stopColor={`var(--${key})`} stopOpacity={0.82} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
              <YAxis width={44} tickLine={false} axisLine={false} fontSize={10} stroke="var(--muted-foreground)"
                tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)} mil` : String(v))} />
              <Tooltip formatter={(v) => brl(Number(v))} cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                contentStyle={{ background: "var(--popover)", border: "1px solid var(--panel-rim-mid)", borderRadius: 12, boxShadow: "var(--elevation-floating)", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="income" name="Receitas" fill="url(#evolution-income)" radius={[6, 6, 2, 2]} isAnimationActive={false} />
              <Bar dataKey="expense" name="Despesas" fill="url(#evolution-expense)" radius={[6, 6, 2, 2]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </ClientOnly>
      </div>
    </section>
  );
}
