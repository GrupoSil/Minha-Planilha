import { buildCsv, csvAmount, downloadCsv } from "@/lib/csv";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { SHARED_RECEIPT_ELEMENT, sharedReceiptSchema } from "@/lib/shared-receipt";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { CalendarPlus, LogOut, UtensilsCrossed, Wallet } from "lucide-react";
import { useTransactions, type Transaction } from "@/hooks/use-transactions";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { AuthForm } from "@/components/AuthForm";
import { BalanceCards } from "@/components/BalanceCards";
import { MonthFilter } from "@/components/MonthFilter";
import { TransactionForm } from "@/components/TransactionForm";
import { ReceiptImport, type ReceiptImportHandle } from "@/components/ReceiptImport";
import { ImportMenu, ExportMenu } from "@/components/ImportExportMenus";
import { useMealCardTransactions, type MealCardTransaction } from "@/hooks/use-meal-card-transactions";
import { StatementImport, type StatementImportHandle } from "@/components/StatementImport";
import { useCustomCategories } from "@/hooks/use-custom-categories";
import { expenseCategoryOptions } from "@/lib/expense-categories";
import { INCOME_CATEGORIES } from "@/hooks/use-transactions";
import type { ReceiptDraft } from "@/lib/receipt";
import { TransactionList } from "@/components/TransactionList";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NotificationToggle } from "@/components/NotificationToggle";
import { ListFilters, ALL_CATEGORIES, matchesSearch } from "@/components/ListFilters";
import { TotalSummary } from "@/components/TotalSummary";
import { FinancialInsights } from "@/components/FinancialInsights";
import { MonthlyEvolution } from "@/components/MonthlyEvolution";
import { brl, monthLabel } from "@/lib/format";
import { fixedExpensesToCopy, nextMonthDate } from "@/lib/recurrence";
import { computeBalances, sumAmounts } from "@/lib/balance";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Minha Planilha Financeira" },
      {
        name: "description",
        content:
          "Cadastre receitas e despesas e acompanhe seu controle financeiro mensal em uma visão clara.",
      },
      { property: "og:title", content: "Minha Planilha Financeira" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        property: "og:description",
        content:
          "Cadastre receitas e despesas e acompanhe seu controle financeiro mensal em uma visão clara.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const [sharedFile, setSharedFile] = useState<File | null>(null);
  const [sharedError, setSharedError] = useState<string | null>(null);
  useEffect(() => {
    const element = document.getElementById(SHARED_RECEIPT_ELEMENT);
    if (!element) return;
    const raw = element.textContent;
    element.remove();
    try {
      const payload = sharedReceiptSchema.parse(JSON.parse(raw ?? "{}"));
      if ("error" in payload) { setSharedError(payload.error); return; }
      const binary = atob(payload.base64);
      const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
      setSharedFile(new File([bytes], "comprovante", { type: payload.type }));
    } catch {
      setSharedError("Não foi possível receber o comprovante. Compartilhe novamente.");
    }
  }, []);
  const { user, loading: authLoading } = useAuth();
  useEffect(() => {
    if (authLoading || !sharedError) return;
    toast.error(sharedError);
    setSharedError(null);
  }, [authLoading, sharedError]);
  const { transactions, add, addMany, remove, update, updateStatus } = useTransactions();

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Carregando...
      </div>
    );
  }
  if (!user) {
    return (
      <>
        <Toaster richColors position="top-right" />
        <AuthForm />
      </>
    );
  }
  return <Dashboard transactions={transactions} add={add} addMany={addMany} remove={remove} update={update} updateStatus={updateStatus} userEmail={user.email ?? ""} sharedFile={sharedFile} onSharedConsumed={() => setSharedFile(null)} />;
}

interface DashboardProps {
  transactions: Transaction[];
  add: ReturnType<typeof useTransactions>["add"];
  remove: ReturnType<typeof useTransactions>["remove"];
  update: ReturnType<typeof useTransactions>["update"];
  addMany: ReturnType<typeof useTransactions>["addMany"];
  updateStatus: ReturnType<typeof useTransactions>["updateStatus"];
  userEmail: string;
  sharedFile: File | null;
  onSharedConsumed: () => void;
}

function Dashboard({ transactions, add, addMany, remove, update, updateStatus, userEmail, sharedFile, onSharedConsumed }: DashboardProps) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [receiptDraft, setReceiptDraft] = useState<ReceiptDraft | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(ALL_CATEGORIES);
  const { customCategories } = useCustomCategories();
  const meal = useMealCardTransactions();
  const receiptRef = useRef<ReceiptImportHandle>(null);
  const sheetRef = useRef<StatementImportHandle>(null);
  const [importBusy, setImportBusy] = useState(false);

  async function removeWithUndo(id: string) {
    const t = transactions.find((x) => x.id === id);
    if (!t || !(await remove(id))) { toast.error("Não foi possível excluir o lançamento."); return; }
    const { id: _id, ...rest } = t;
    toast.success("Lançamento excluído", {
      duration: 6000,
      action: { label: "Desfazer", onClick: () => { add(rest).catch(() => toast.error("Não foi possível desfazer.")); } },
    });
  }

  const monthTx = useMemo(
    () =>
      transactions.filter((t) => {
        const d = new Date(t.date + "T00:00:00");
        return d.getFullYear() === year && d.getMonth() === month;
      }),
    [transactions, year, month],
  );

  const incomes = monthTx
    .filter((t) => t.type === "income")
    .sort((a, b) => a.date.localeCompare(b.date));
  const expenses = monthTx
    .filter((t) => t.type === "expense")
    .sort((a, b) => a.date.localeCompare(b.date));
  const directExpenses = expenses.filter((t) => (t.kind ?? "direta") === "direta");
  const indirectExpenses = expenses.filter((t) => t.kind === "indireta");
  const totalIncome = sumAmounts(incomes);
  const monthCategories = [...new Set(monthTx.map((t) => t.category))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const visible = <T extends Transaction>(list: T[]) =>
    list.filter((t) => matchesSearch(t.description, search) && (categoryFilter === ALL_CATEGORIES || t.category === categoryFilter));
  const totalDirectExpense = sumAmounts(directExpenses);
  const totalIndirectExpense = sumAmounts(indirectExpenses);
  const totalMonthExpense = sumAmounts(expenses);

  const { previousBalance, incomeWithPrevious, currentBalance, futureBalance, totalIncomeAll, totalExpenseAll } = useMemo(
    () => computeBalances(transactions, year, month),
    [transactions, year, month],
  );

  const [copying, setCopying] = useState(false);
  async function repeatFixedNextMonth() {
    const ny = month === 11 ? year + 1 : year;
    const nm = (month + 1) % 12;
    const nextRows = transactions.filter((t) => {
      const d = new Date(t.date + "T00:00:00");
      return d.getFullYear() === ny && d.getMonth() === nm;
    });
    const toCopy = fixedExpensesToCopy(directExpenses, nextRows);
    const label = monthLabel(ny, nm);
    if (toCopy.length === 0) {
      toast.info(directExpenses.length === 0 ? "Não há despesas fixas neste mês." : `As despesas fixas já estão em ${label}.`);
      return;
    }
    if (!window.confirm(`Copiar ${toCopy.length} despesa(s) fixa(s) para ${label} como agendadas? Depois você pode editar valores e datas.`)) return;
    setCopying(true);
    try {
      await addMany(toCopy.map((t) => ({
        type: "expense" as const, description: t.description, amount: t.amount, category: t.category,
        date: nextMonthDate(t.date), status: "scheduled" as const, kind: "direta" as const,
      })));
      toast.success(`${toCopy.length} despesa(s) fixa(s) copiada(s) para ${label}`, {
        action: { label: "Ver", onClick: () => { setYear(ny); setMonth(nm); } },
      });
    } catch {
      toast.error("Não foi possível copiar as despesas fixas.");
    } finally {
      setCopying(false);
    }
  }

  function exportCsv(all: boolean) {
    const header = ["Data", "Tipo", "Descrição", "Categoria", "Tipo de despesa", "Status", "Valor"];
    const list = [...(all ? transactions : monthTx)].sort((x, y) => x.date.localeCompare(y.date));
    const rows = list.map((t) => [
      t.date,
      t.type === "income" ? "Receita" : "Despesa",
      t.description,
      t.category,
      t.type === "expense" ? (t.kind === "indireta" ? "Variável" : "Fixa") : "",
      t.type === "expense" ? (t.status === "scheduled" ? "Agendada" : "Paga") : "",
      csvAmount(t.amount),
    ]);
    downloadCsv(all ? "planilha-completa.csv" : `planilha-${year}-${String(month + 1).padStart(2, "0")}.csv`, buildCsv(header, rows));
  }

  return (
    <div className="min-h-screen bg-background">
      <Toaster richColors position="top-right" />
      <header className="app-header">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-4 sm:py-4">
          <div className="flex min-w-0 items-center gap-2">
            <div className="brand-mark shrink-0 rounded-xl bg-primary/10 p-2.5">
              <Wallet className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold leading-tight sm:text-lg">
                Minha Planilha Financeira
              </h1>
              <p className="truncate text-xs text-muted-foreground">
                {userEmail}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <NotificationToggle />
            <ThemeToggle />
            <TransactionForm
              onAdd={add}
              transaction={editingTransaction}
              receiptDraft={receiptDraft}
              onEdit={async (t) => { await update(t.id, t); setEditingTransaction(null); setFormOpen(false); }}
              open={formOpen || !!editingTransaction}
              onOpenChange={(open) => {
                setFormOpen(open);
                if (!open) { setEditingTransaction(null); setReceiptDraft(null); }
              }}
            />
            <Button
              variant="outline"
              size="icon"
              onClick={() => supabase.auth.signOut()}
              title="Sair"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl gap-1 px-3 pb-2 sm:px-4">
          <Link
            to="/"
            className="nav-tab-active inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-primary"
          >
            <Wallet className="h-3.5 w-3.5" />
            Minha conta
          </Link>
          <Link
            to="/cartao-alimentacao"
            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground"
          >
            <UtensilsCrossed className="h-3.5 w-3.5" />
            Cartão Alimentação
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-3 py-5 sm:px-4 sm:py-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <MonthFilter
            year={year}
            month={month}
            onChange={(y, m) => {
              setYear(y);
              setMonth(m);
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
          <ReceiptImport ref={receiptRef} onBusy={setImportBusy} sharedFile={sharedFile} onSharedConsumed={onSharedConsumed} onRead={(draft) => {
            setEditingTransaction(null);
            setReceiptDraft(draft);
            setFormOpen(true);
            if (draft.date) {
              const paymentDate = new Date(`${draft.date}T00:00:00`);
              setYear(paymentDate.getFullYear());
              setMonth(paymentDate.getMonth());
            }
          }} />
          <StatementImport ref={sheetRef} onBusy={setImportBusy} defaultModule="account" targets={{
            account: { existing: transactions, expenseCategories: expenseCategoryOptions(customCategories, ""), incomeCategories: INCOME_CATEGORIES,
              onSave: (recs) => addMany(recs as Omit<Transaction, "id">[]) },
            meal: { existing: meal.transactions, expenseCategories: [], incomeCategories: [],
              onSave: (recs) => meal.addMany(recs as Omit<MealCardTransaction, "id">[]) },
          }} />
          <ImportMenu busy={importBusy} onReceipt={() => receiptRef.current?.pick()} onSpreadsheet={() => sheetRef.current?.pick()} />
          <ExportMenu onMonth={() => exportCsv(false)} onAll={() => exportCsv(true)} monthDisabled={monthTx.length === 0} allDisabled={transactions.length === 0} />
          <Button variant="outline" size="sm" onClick={repeatFixedNextMonth} disabled={copying || directExpenses.length === 0} title="Copiar as despesas fixas deste mês para o mês seguinte">
            <CalendarPlus className="mr-1 h-4 w-4" />
            <span className="hidden sm:inline">Repetir fixas no próximo mês</span>
            <span className="sm:hidden">Repetir fixas</span>
          </Button>
          </div>
        </div>

        <ListFilters search={search} onSearch={setSearch} category={categoryFilter} onCategory={setCategoryFilter} categories={monthCategories} />

        <BalanceCards income={incomeWithPrevious} current={currentBalance} expense={totalMonthExpense} />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TransactionList
            title="Receitas"
            variant="income"
            items={visible(incomes)}
            total={totalIncome}
            onRemove={removeWithUndo}
            onEdit={setEditingTransaction}
          />
          <div className="space-y-4">
            <TransactionList
              title="Despesas Fixas"
              variant="expense"
              items={visible(directExpenses)}
              total={totalDirectExpense}
              onRemove={removeWithUndo}
              onToggleStatus={updateStatus}
              onEdit={setEditingTransaction}
            />
            <TransactionList
              title="Despesas Variáveis"
              variant="expense"
              items={visible(indirectExpenses)}
              total={totalIndirectExpense}
              onRemove={removeWithUndo}
              onToggleStatus={updateStatus}
              onEdit={setEditingTransaction}
            />
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          {monthTx.length} lançamento{monthTx.length === 1 ? "" : "s"} em{" "}
          <span className="capitalize">{monthLabel(year, month)}</span>
        </p>

        <TotalSummary
          previous={previousBalance}
          income={totalIncomeAll}
          expense={totalExpenseAll}
          future={futureBalance}
        />

        <MonthlyEvolution transactions={transactions} year={year} month={month} />

        <FinancialInsights transactions={transactions} year={year} month={month} />

        <p className="text-center text-[10px] text-muted-foreground/60">
          App criado por Aurélio Fernando
        </p>
      </main>
    </div>
  );
}
