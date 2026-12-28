import { Card, CardContent } from "@/components/ui/card";
import { brl } from "@/lib/format";
import { ArrowDownCircle, ArrowUpCircle, Wallet } from "lucide-react";

interface Props {
  income: number;
  current: number;
  expense: number;
}

export function BalanceCards({ income, current, expense }: Props) {
  const cls = (v: number) => (v >= 0 ? "text-income" : "text-expense");

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Card data-accent="income">
        <CardContent className="flex items-center gap-3 p-4">
          <div className="metric-icon rounded-full bg-income/10 p-2">
            <ArrowUpCircle className="h-5 w-5 text-income" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Receitas do Mês</p>
            <p className={`text-lg font-semibold ${cls(income)}`}>{brl(income)}</p>
            <p className="text-[11px] text-muted-foreground">
              Saldo anterior + receitas do mês
            </p>
          </div>
        </CardContent>
      </Card>
      <Card data-accent="expense">
        <CardContent className="flex items-center gap-3 p-4">
          <div className="metric-icon rounded-full bg-expense/10 p-2">
            <ArrowDownCircle className="h-5 w-5 text-expense" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Despesas do Mês</p>
            <p className="text-lg font-semibold text-expense">{brl(expense)}</p>
            <p className="text-[11px] text-muted-foreground">
              Fixas + variáveis do mês
            </p>
          </div>
        </CardContent>
      </Card>
      <Card className="sm:col-span-2">
        <CardContent className="flex items-center gap-3 p-4">
          <div className="metric-icon rounded-full bg-primary/10 p-2">
            <Wallet className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Saldo do Mês</p>
            <p className={`text-lg font-semibold ${cls(current)}`}>{brl(current)}</p>
            <p className="text-[11px] text-muted-foreground">
              Saldo anterior + receitas do mês − despesas pagas do mês
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
