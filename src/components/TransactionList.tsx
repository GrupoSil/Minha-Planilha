import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pencil, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { brl, formatDate } from "@/lib/format";
import { categoryIcon } from "@/lib/category-icons";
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
  const badgeClass = isIncome ? "bg-income/12 text-income" : "bg-expense/12 text-expense";
  const Icon = isIncome ? TrendingUp : TrendingDown;
  const [pendingDelete, setPendingDelete] = useState<T | null>(null);

  return (
    <Card className="flex flex-col" data-accent={variant}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className={`h-4 w-4 ${accentClass}`} />
          {title}
        </CardTitle>
        <span className={`text-sm font-semibold ${accentClass}`}>{brl(total)}</span>
      </CardHeader>
      <CardContent className="flex-1">
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Nenhum lançamento neste mês
          </p>
        ) : (
          items.map((t) => {
            const isScheduled = !isIncome && t.status === "scheduled";
            const CatIcon = categoryIcon(t.category, variant);
            return (
              <div key={t.id} className="group flex items-start gap-3 rounded-lg border-b border-border/70 py-3 transition-colors last:border-b-0 hover:bg-accent/35">
                <span className={`metric-icon mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${badgeClass}`} aria-hidden>
                  <CatIcon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-2">
                    <p className="min-w-0 flex-1 break-words text-sm font-semibold">{t.description}</p>
                    <span className={`shrink-0 text-sm font-semibold tabular-nums ${accentClass}`}>{brl(t.amount)}</span>
                    {onEdit && (
                      <Button size="icon" variant="ghost" className="-my-1 h-7 w-7 shrink-0 text-muted-foreground hover:text-primary" onClick={() => onEdit(t)} aria-label="Editar lançamento">
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    <Button size="icon" variant="ghost" className="-my-1 h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive" onClick={() => setPendingDelete(t)} aria-label="Remover lançamento">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <p className="break-words text-xs text-muted-foreground">
                      {t.category ? `${t.category} - ` : ""}{formatDate(t.date)}
                    </p>
                    {!isIncome && onToggleStatus && (
                      <Button
                        variant="ghost"
                        type="button"
                        onClick={() => onToggleStatus(t.id, isScheduled ? "paid" : "scheduled")}
                        className={`min-h-9 shrink-0 rounded-full px-3 py-1 text-xs font-semibold uppercase transition-colors ${
                          isScheduled
                            ? "bg-scheduled text-scheduled-foreground hover:bg-scheduled/80"
                            : "bg-income/15 text-income hover:bg-income/25"
                        }`}
                        title="Clique para alternar status"
                      >
                        {isScheduled ? "Agendada" : "Paga"}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </CardContent>
      <AlertDialog open={pendingDelete !== null} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir este lançamento?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete ? `${pendingDelete.description} - ${brl(pendingDelete.amount)}` : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => { if (pendingDelete) onRemove(pendingDelete.id); setPendingDelete(null); }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
