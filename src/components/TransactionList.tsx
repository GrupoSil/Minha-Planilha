import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pencil, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { brl, formatDate } from "@/lib/format";
import type { ExpenseStatus } from "@/hooks/use-transactions";

export interface TransactionListItem {
  id: string;
  type: "income" | "expense";
  description: string;
  amount: number;
  date: string;
  category?: string;
  status?: ExpenseStatus;
}

interface Props<T extends TransactionListItem> {
  title: string;
  variant: "income" | "expense";
  items: T[];
  total: number;
  onRemove: (id: string) => void;
  onToggleStatus?: (id: string, status: ExpenseStatus) => void;
  onEdit?: (t: T) => void;
}

export function TransactionList<T extends TransactionListItem>({
  title,
  variant,
  items,
  total,
  onRemove,
  onToggleStatus,
  onEdit,
}: Props<T>) {
  const isIncome = variant === "income";
  const accentClass = isIncome ? "text-income" : "text-expense";
  const borderClass = isIncome ? "border-l-income" : "border-l-expense";
  const Icon = isIncome ? TrendingUp : TrendingDown;

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className={`h-4 w-4 ${accentClass}`} />
          {title}
        </CardTitle>
        <span className={`text-sm font-semibold ${accentClass}`}>{brl(total)}</span>
      </CardHeader>
      <CardContent className="flex-1 space-y-2">
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Nenhum lançamento neste mês
          </p>
        ) : (
          items.map((t) => {
            const isScheduled = !isIncome && t.status === "scheduled";
            return (
              <div
                key={t.id}
                className={`flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border-l-4 ${borderClass} bg-muted/40 px-2 py-2 sm:flex-nowrap sm:px-3`}
              >
                <div className="min-w-0 flex-1 basis-full sm:basis-0">
                  <p className="truncate text-sm font-medium">{t.description}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {t.category ? `${t.category} • ` : ""}{formatDate(t.date)}
                  </p>
                </div>
                {!isIncome && onToggleStatus && (
                  <Button
                    variant="ghost"
                    type="button"
                    onClick={() =>
                      onToggleStatus(t.id, isScheduled ? "paid" : "scheduled")
                    }
                    className={`h-auto shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase transition-colors ${
                      isScheduled
                        ? "bg-scheduled text-scheduled-foreground hover:bg-scheduled/80"
                        : "bg-income/15 text-income hover:bg-income/25"
                    }`}
                    title="Clique para alternar status"
                  >
                    {isScheduled ? "Agendada" : "Paga"}
                  </Button>
                )}
                <span className={`shrink-0 text-sm font-semibold ${accentClass} ml-auto sm:ml-0`}>
                  {isIncome ? "+" : "-"} {brl(t.amount)}
                </span>
                {onEdit && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 shrink-0 text-muted-foreground hover:text-primary"
                    onClick={() => onEdit(t)}
                    aria-label="Editar lançamento"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                  onClick={() => onRemove(t.id)}
                  aria-label="Remover lançamento"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
