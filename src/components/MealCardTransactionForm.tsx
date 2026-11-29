import { todaySaoPaulo } from "@/lib/format";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import type {
  MealCardTransaction,
  MealCardTransactionType,
} from "@/hooks/use-meal-card-transactions";

const schema = z.object({
  type: z.enum(["income", "expense"]),
  description: z.string().trim().min(1, "Descrição obrigatória").max(80),
  amount: z.number().positive("Valor deve ser maior que zero"),
  date: z.string().min(1, "Data obrigatória"),
});

interface Props {
  onAdd: (t: Omit<MealCardTransaction, "id">) => void;
  onEdit?: (t: MealCardTransaction) => void;
  transaction?: MealCardTransaction | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function MealCardTransactionForm({
  onAdd,
  onEdit,
  transaction,
  open: openProp,
  onOpenChange,
}: Props) {
  const isEdit = !!transaction;
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<MealCardTransactionType>("expense");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => todaySaoPaulo());

  useEffect(() => {
    if (transaction) {
      setType(transaction.type);
      setDescription(transaction.description);
      setAmount(String(transaction.amount).replace(".", ","));
      setDate(transaction.date);
    } else {
      reset();
    }
  }, [transaction]);

  function reset() {
    setType("expense");
    setDescription("");
    setAmount("");
    setDate(todaySaoPaulo());
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse({
      type,
      description,
      amount: Number(amount.replace(",", ".")),
      date,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    if (isEdit && transaction && onEdit) {
      onEdit({ ...transaction, ...parsed.data });
      toast.success("Lançamento atualizado");
      setOpen(false);
    } else {
      onAdd(parsed.data);
      toast.success(type === "income" ? "Receita adicionada" : "Despesa adicionada");
      reset();
      setOpen(false);
    }
  }

  const isControlled = openProp !== undefined;
  const dialogOpen = isControlled ? openProp : open;
  const setDialogOpen = (v: boolean) => {
    if (isControlled) {
      onOpenChange?.(v);
    } else {
      setOpen(v);
    }
  };

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      {!isEdit && (
        <DialogTrigger asChild>
          <Button size="sm" className="sm:h-10 sm:px-6 sm:text-base">
            <Plus className="h-4 w-4 sm:mr-1" />
            <span className="hidden sm:inline">Novo lançamento</span>
            <span className="sm:hidden">Novo</span>
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Editar lançamento" : "Novo lançamento (Cartão Alimentação)"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={type === "income" ? "default" : "outline"}
              className={
                type === "income"
                  ? "bg-income text-income-foreground hover:bg-income/90"
                  : ""
              }
              onClick={() => setType("income")}
            >
              Receita
            </Button>
            <Button
              type="button"
              variant={type === "expense" ? "default" : "outline"}
              className={
                type === "expense"
                  ? "bg-expense text-expense-foreground hover:bg-expense/90"
                  : ""
              }
              onClick={() => setType("expense")}
            >
              Despesa
            </Button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mc-description">Descrição</Label>
            <Input
              id="mc-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Supermercado"
              maxLength={80}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="mc-amount">Valor (R$)</Label>
              <Input
                id="mc-amount"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mc-date">Data</Label>
              <Input
                id="mc-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="submit" className="w-full">
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
