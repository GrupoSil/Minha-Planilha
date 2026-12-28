import { Card, CardContent } from "@/components/ui/card";
import { brl } from "@/lib/format";
import { ArrowDownCircle, ArrowUpCircle, CalendarClock, History, Scale } from "lucide-react";

interface Props {
  income: number;
  expense: number;
  previous?: number;
  future?: number;
}

export function TotalSummary({ income, expense, previous, future }: Props) {
  const balance = income - expense;
  const hasPrevious = typeof previous === "number";
  const hasFuture = typeof future === "number";
  const gridCls = hasPrevious && hasFuture
    ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
    : hasFuture
      ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      : "grid gap-3 sm:grid-cols-3";

  return (
    <div className={gridCls}>
      {hasPrevious && (
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="metric-icon rounded-full bg-primary/10 p-2">
              <History className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Saldo Anterior</p>
              <p
                className={`text-lg font-semibold ${
                  (previous ?? 0) >= 0 ? "text-income" : "text-expense"
                }`}
              >
                {brl(previous ?? 0)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Acumulado até o mês anterior
              </p>
            </div>
          </CardContent>
        </Card>
      )}
      <Card data-accent="income">
        <CardContent className="flex items-center gap-3 p-4">
          <div className="metric-icon rounded-full bg-income/10 p-2">
            <ArrowUpCircle className="h-5 w-5 text-income" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total Receitas</p>
            <p className="text-lg font-semibold text-income">{brl(income)}</p>
          </div>
        </CardContent>
      </Card>
      <Card data-accent="expense">
        <CardContent className="flex items-center gap-3 p-4">
          <div className="metric-icon rounded-full bg-expense/10 p-2">
            <ArrowDownCircle className="h-5 w-5 text-expense" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total Despesas</p>
            <p className="text-lg font-semibold text-expense">{brl(expense)}</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex items-center gap-3 p-4">
          <div className="metric-icon rounded-full bg-primary/10 p-2">
            <Scale className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Diferença</p>
            <p
              className={`text-lg font-semibold ${
                balance >= 0 ? "text-income" : "text-expense"
              }`}
            >
              {brl(balance)}
            </p>
          </div>
        </CardContent>
      </Card>
      {hasFuture && (
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="metric-icon rounded-full bg-primary/10 p-2">
              <CalendarClock className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Saldo Futuro</p>
              <p
                className={`text-lg font-semibold ${
                  future >= 0 ? "text-income" : "text-expense"
                }`}
              >
                {brl(future)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Inclui anterior + agendadas
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
