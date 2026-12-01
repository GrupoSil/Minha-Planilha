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
    <section aria-labelledby="evolution-title" className="min-w-0 border-t pt-6">
      <h2 id="evolution-title" className="mb-1 flex items-center gap-2 text-base font-semibold">
        <BarChart3 className="h-5 w-5 text-primary" />Evolução mensal
      </h2>
      <p className="mb-3 text-xs text-muted-foreground">Receitas e despesas dos últimos 6 meses, incluindo agendadas.</p>
      <div className="h-[260px] w-full min-w-0">
        <ClientOnly fallback={null}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
              <YAxis width={44} tickLine={false} axisLine={false} fontSize={10} stroke="var(--muted-foreground)"
                tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)} mil` : String(v))} />
              <Tooltip formatter={(v) => brl(Number(v))} cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="income" name="Receitas" fill="var(--income)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="expense" name="Despesas" fill="var(--expense)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </ClientOnly>
      </div>
    </section>
  );
}
