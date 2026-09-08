import { Card, CardContent } from "@/components/ui/card";
import { brl } from "@/lib/format";
import { ArrowDownCircle, ArrowUpCircle, Scale } from "lucide-react";

interface Props {
  income: number;
  expense: number;
}

export function TotalSummary({ income, expense }: Props) {
  const balance = income - expense;
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Card>
        <CardContent className="flex items-center gap-3 p-4">
          <div className="rounded-full bg-income/10 p-2">
            <ArrowUpCircle className="h-5 w-5 text-income" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total Receitas</p>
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
            <p className="text-xs text-muted-foreground">Total Despesas</p>
            <p className="text-lg font-semibold text-expense">{brl(expense)}</p>
          </div>
        </CardContent>
      </Card>
      <Card className="border-primary/40">
        <CardContent className="flex items-center gap-3 p-4">
          <div className="rounded-full bg-primary/10 p-2">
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
    </div>
  );
}
