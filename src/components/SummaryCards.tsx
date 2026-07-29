import { Card, CardContent } from "@/components/ui/card";
import { brl } from "@/lib/format";
import { ArrowDownCircle, ArrowUpCircle, Sigma } from "lucide-react";

interface Props {
  income: number;
  directExpense: number;
  indirectExpense: number;
}

export function SummaryCards({ income, directExpense, indirectExpense }: Props) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardContent className="flex items-center gap-3 p-4">
          <div className="rounded-full bg-income/10 p-2">
            <ArrowUpCircle className="h-5 w-5 text-income" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Receitas</p>
            <p className="text-lg font-semibold text-income">{brl(income)}</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex items-center gap-3 p-4">
          <div className="rounded-full bg-expense/10 p-2">
            <ArrowDownCircle className="h-5 w-5 text-expense" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Despesas Fixas</p>
            <p className="text-lg font-semibold text-expense">{brl(directExpense)}</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex items-center gap-3 p-4">
          <div className="rounded-full bg-expense/10 p-2">
            <ArrowDownCircle className="h-5 w-5 text-expense" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Despesas Variáveis</p>
            <p className="text-lg font-semibold text-expense">{brl(indirectExpense)}</p>
          </div>
        </CardContent>
      </Card>
      <Card className="border-expense/40">
        <CardContent className="flex items-center gap-3 p-4">
          <div className="rounded-full bg-expense/10 p-2">
            <Sigma className="h-5 w-5 text-expense" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total de Despesas</p>
            <p className="text-lg font-semibold text-expense">
              {brl(directExpense + indirectExpense)}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
