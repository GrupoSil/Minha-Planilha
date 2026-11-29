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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Tag } from "lucide-react";
import { toast } from "sonner";
import type { ReceiptDraft } from "@/lib/receipt";
import { useCustomCategories, MAX_CATEGORY_LENGTH } from "@/hooks/use-custom-categories";
import { expenseCategoryOptions } from "@/lib/expense-categories";
import { categoryIcon } from "@/lib/category-icons";
import {
  INCOME_CATEGORIES,
  type ExpenseKind,
  type ExpenseStatus,
  type Transaction,
  type TransactionType,
} from "@/hooks/use-transactions";

const schema = z
  .object({
    type: z.enum(["income", "expense"]),
    description: z.string().trim().min(1, "Descrição obrigatória").max(80),
    amount: z.number().positive("Valor deve ser maior que zero"),
    category: z.string().min(1, "Selecione uma categoria"),
    date: z.string().min(1, "Data obrigatória"),
    status: z.enum(["paid", "scheduled"]).optional(),
    kind: z.enum(["direta", "indireta"]).optional(),
  })
  .refine((d) => d.type !== "expense" || !!d.status, {
    message: "Selecione o status da despesa",
    path: ["status"],
  })
  .refine((d) => d.type !== "expense" || !!d.kind, {
    message: "Selecione se a despesa é fixa ou variável",
    path: ["kind"],
  });

interface Props {
  onAdd: (t: Omit<Transaction, "id">) => void | Promise<void>;
  onEdit?: (t: Transaction) => void | Promise<void>;
  receiptDraft?: ReceiptDraft | null;
  transaction?: Transaction | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function TransactionForm({
  onAdd,
  onEdit,
  transaction,
  open: openProp,
  onOpenChange,
  receiptDraft,
}: Props) {
  const isEdit = !!transaction;
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<TransactionType>("expense");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(() => todaySaoPaulo());
  const [status, setStatus] = useState<ExpenseStatus>("paid");
  const [kind, setKind] = useState<ExpenseKind>("direta");
  const [saving, setSaving] = useState(false);
  const { customCategories, addCategory } = useCustomCategories();
  const [newCategoryOpen, setNewCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  const expenseOptions = expenseCategoryOptions(customCategories, type === "expense" ? category : "");

  useEffect(() => {
    if (transaction) {
      setType(transaction.type);
      setDescription(transaction.description);
      setAmount(String(transaction.amount).replace(".", ","));
      setCategory(transaction.category);
      setDate(transaction.date);
      setStatus(transaction.status ?? "paid");
      setKind(transaction.kind ?? "direta");
    } else if (receiptDraft) {
      setType("expense");
      setDescription(receiptDraft.description);
      setAmount(receiptDraft.amount === null ? "" : String(receiptDraft.amount).replace(".", ","));
      setCategory("");
      setDate(receiptDraft.date);
      setStatus(receiptDraft.status);
      setKind("indireta");
    } else {
      reset();
    }
  }, [transaction, receiptDraft]);

  function reset() {
    setType("expense");
    setDescription("");
    setAmount("");
    setCategory("");
    setDate(todaySaoPaulo());
    setStatus("paid");
    setKind("direta");
  }

  function handleAddCategory() {
    const created = addCategory(newCategoryName);
    if (!created) {
      const trimmed = newCategoryName.trim();
      const existing = expenseOptions.find(
        (c) => c.localeCompare(trimmed, "pt-BR", { sensitivity: "base" }) === 0,
      );
      if (existing) {
        setCategory(existing);
        setNewCategoryOpen(false);
        setNewCategoryName("");
        return;
      }
      toast.error("Nome de categoria inválido ou limite de categorias atingido.");
      return;
    }
    setCategory(created);
    setNewCategoryOpen(false);
    setNewCategoryName("");
    toast.success(`Categoria "${created}" criada`);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    const parsed = schema.safeParse({
      type,
      description,
      amount: Number(amount.replace(",", ".")),
      category,
      date,
      status: type === "expense" ? status : undefined,
      kind: type === "expense" ? kind : undefined,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Confira os dados do lançamento.");
      return;
    }
    const value: Omit<Transaction, "id"> = {
      type: parsed.data.type,
      description: parsed.data.description,
      amount: parsed.data.amount,
      category: parsed.data.category,
      date: parsed.data.date,
      ...(parsed.data.type === "expense" ? { status, kind } : {}),
    };
    setSaving(true);
    try {
      if (isEdit && transaction && onEdit) {
        await onEdit({ ...transaction, ...value });
        toast.success("Lançamento atualizado");
      } else {
        await onAdd(value);
        toast.success(type === "income" ? "Receita adicionada" : "Despesa adicionada");
      }
      setDialogOpen(false);
      reset();
    } catch {
      toast.error(
        "Não foi possível salvar o lançamento. Seus dados foram mantidos; tente novamente.",
      );
    } finally {
      setSaving(false);
    }
  }

  const isControlled = openProp !== undefined;
  const dialogOpen = isControlled ? openProp : open;
  const setDialogOpen = (v: boolean) => {
    if (saving) return;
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
            {isEdit
              ? "Editar lançamento"
              : receiptDraft
                ? "Revisar despesa do comprovante"
                : "Novo lançamento"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <fieldset disabled={saving} className="space-y-4 min-w-0">
            {!receiptDraft && (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={type === "income" ? "default" : "outline"}
                  className={
                    type === "income" ? "bg-income text-income-foreground hover:bg-income/90" : ""
                  }
                  onClick={() => {
                    setType("income");
                    setCategory("");
                  }}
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
                  onClick={() => {
                    setType("expense");
                    setCategory("");
                  }}
                >
                  Despesa
                </Button>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="description">Descrição</Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Supermercado"
                maxLength={80}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="amount">Valor (R$)</Label>
                <Input
                  id="amount"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0,00"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="date">
                  {type === "expense" && status === "scheduled" ? "Data agendada" : "Data"}
                </Label>
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select
                value={category}
                onValueChange={(v) => {
                  if (v === "__nova__") {
                    setNewCategoryOpen(true);
                    return;
                  }
                  setCategory(v);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma categoria" />
                </SelectTrigger>
                <SelectContent>
                  {(type === "income" ? INCOME_CATEGORIES : expenseOptions).map((c) => {
                    const Icon = categoryIcon(c, type);
                    return <SelectItem key={c} value={c}>
                      <span className="flex items-center gap-2"><Icon className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="break-words">{c}</span></span>
                    </SelectItem>;
                  })}
                  {type === "expense" && (
                    <SelectItem value="__nova__" className="text-primary font-medium">
                      <span className="inline-flex items-center gap-1">
                        <Tag className="h-3.5 w-3.5" />
                        Nova categoria…
                      </span>
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              {type === "expense" && newCategoryOpen && (
                <div className="flex items-center gap-2 pt-1">
                  <Input
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Nome da nova categoria"
                    maxLength={MAX_CATEGORY_LENGTH}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddCategory();
                      }
                    }}
                  />
                  <Button type="button" size="sm" onClick={handleAddCategory}>
                    Adicionar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setNewCategoryOpen(false);
                      setNewCategoryName("");
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              )}
            </div>

            {type === "expense" && (
              <div className="space-y-1.5">
                <Label>Status da despesa</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={status === "paid" ? "default" : "outline"}
                    className={
                      status === "paid" ? "bg-income text-income-foreground hover:bg-income/90" : ""
                    }
                    onClick={() => setStatus("paid")}
                  >
                    Paga
                  </Button>
                  <Button
                    type="button"
                    variant={status === "scheduled" ? "default" : "outline"}
                    onClick={() => setStatus("scheduled")}
                  >
                    Agendada
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Pagas entram no Saldo Atual. Agendadas só entram no Saldo Futuro.
                </p>
              </div>
            )}

            {type === "expense" && (
              <div className="space-y-1.5">
                <Label>Tipo da despesa</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={kind === "direta" ? "default" : "outline"}
                    onClick={() => setKind("direta")}
                  >
                    Fixa
                  </Button>
                  <Button
                    type="button"
                    variant={kind === "indireta" ? "default" : "outline"}
                    onClick={() => setKind("indireta")}
                  >
                    Variável
                  </Button>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Salvando…" : "Salvar"}
              </Button>
            </DialogFooter>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
