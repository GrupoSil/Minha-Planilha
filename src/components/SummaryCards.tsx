import { Card, CardContent } from "@/components/ui/card";
import { brl } from "@/lib/format";
import { ArrowDownCircle, ArrowUpCircle } from "lucide-react";

interface Props {
  income: number;
  expense: number;
}

export function SummaryCards({ income, expense }: Props) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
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
            <p className="text-xs text-muted-foreground">Despesas</p>
            <p className="text-lg font-semibold text-expense">{brl(expense)}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
