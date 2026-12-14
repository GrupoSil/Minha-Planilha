import { toast } from "sonner";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Toaster } from "@/components/ui/sonner";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CalendarClock,
  LogOut,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";

import {
  useMealCardTransactions,
  type MealCardTransaction,
} from "@/hooks/use-meal-card-transactions";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { AuthForm } from "@/components/AuthForm";
import { ListFilters, matchesSearch } from "@/components/ListFilters";
import { MonthFilter } from "@/components/MonthFilter";
import { MealCardTransactionForm } from "@/components/MealCardTransactionForm";
import { TransactionList } from "@/components/TransactionList";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NotificationToggle } from "@/components/NotificationToggle";
import { TotalSummary } from "@/components/TotalSummary";
import { brl, monthLabel } from "@/lib/format";
import { buildCsv, csvAmount, downloadCsv } from "@/lib/csv";
import { StatementImport, type StatementImportHandle } from "@/components/StatementImport";
import { ImportMenu, ExportMenu } from "@/components/ImportExportMenus";
import { useTransactions, INCOME_CATEGORIES, type Transaction } from "@/hooks/use-transactions";
import { useCustomCategories } from "@/hooks/use-custom-categories";
import { expenseCategoryOptions } from "@/lib/expense-categories";

export const Route = createFileRoute("/cartao-alimentacao")({
  head: () => ({
    meta: [
      { title: "Cartão Alimentação — Minha Planilha Financeira" },
      { property: "og:title", content: "Cartão Alimentação — Minha Planilha Financeira" },
      { property: "og:description", content: "Controle as receitas e despesas do seu cartão alimentação de forma simples." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "description",
        content:
          "Controle as receitas e despesas do seu cartão alimentação de forma simples.",
      },
    ],
  }),
  component: Page,
});

function Page() {
  const { user, loading: authLoading } = useAuth();
  const { transactions, add, addMany, remove, update } = useMealCardTransactions();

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
  return (
    <Dashboard
      transactions={transactions}
      add={add}
      addMany={addMany}
      remove={remove}
      update={update}
      userEmail={user.email ?? ""}
    />
  );
}

interface DashboardProps {
  transactions: MealCardTransaction[];
  add: ReturnType<typeof useMealCardTransactions>["add"];
  addMany: ReturnType<typeof useMealCardTransactions>["addMany"];
  remove: ReturnType<typeof useMealCardTransactions>["remove"];
  update: ReturnType<typeof useMealCardTransactions>["update"];
  userEmail: string;
}

function Dashboard({ transactions, add, addMany, remove, update, userEmail }: DashboardProps) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [editing, setEditing] = useState<MealCardTransaction | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const account = useTransactions();
  const { customCategories } = useCustomCategories();
  const sheetRef = useRef<StatementImportHandle>(null);
  const [importBusy, setImportBusy] = useState(false);

  function exportMeal(list: MealCardTransaction[], filename: string) {
    const rows = [...list].sort((a, b) => a.date.localeCompare(b.date)).map((t) => [
      t.date, t.type === "income" ? "Receita" : "Despesa", t.description, csvAmount(t.amount),
    ]);
    downloadCsv(filename, buildCsv(["Data", "Tipo", "Descrição", "Valor"], rows));
  }

  async function removeWithUndo(id: string) {
    const t = transactions.find((x) => x.id === id);
    if (!t || !(await remove(id))) { toast.error("Não foi possível excluir o lançamento."); return; }
    const { id: _id, ...rest } = t;
    toast.success("Lançamento excluído", {
      duration: 6000,
      action: { label: "Desfazer", onClick: () => { add(rest).catch(() => toast.error("Não foi possível desfazer.")); } },
    });
  }

  const monthStart = useMemo(
    () => new Date(year, month, 1).toISOString().slice(0, 10),
    [year, month],
  );

  const monthTx = useMemo(
    () =>
      transactions.filter((t) => {
        const d = new Date(t.date + "T00:00:00");
        return d.getFullYear() === year && d.getMonth() === month;
      }),
    [transactions, year, month],
  );

  const previousBalance = useMemo(
    () =>
      transactions
        .filter((t) => t.date < monthStart)
        .reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0),
    [transactions, monthStart],
  );


  const incomes = monthTx
    .filter((t) => t.type === "income")
    .sort((a, b) => a.date.localeCompare(b.date));
  const expenses = monthTx
    .filter((t) => t.type === "expense")
    .sort((a, b) => a.date.localeCompare(b.date));
  const totalIncome = incomes.reduce((s, t) => s + t.amount, 0);
  const totalExpense = expenses.reduce((s, t) => s + t.amount, 0);
  const balance = previousBalance + totalIncome - totalExpense;

  const totalIncomeAll = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const totalExpenseAll = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);

  return (
    <div className="min-h-screen bg-background">
      <Toaster richColors position="top-right" />
      <header className="app-header">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-4 sm:py-4">
          <div className="flex min-w-0 items-center gap-2">
            <div className="brand-mark shrink-0 rounded-xl bg-primary/10 p-2.5">
              <UtensilsCrossed className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold leading-tight sm:text-lg">
                Cartão Alimentação
              </h1>
              <p className="truncate text-xs text-muted-foreground">{userEmail}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <NotificationToggle />
            <ThemeToggle />
            <MealCardTransactionForm
              onAdd={add}
              transaction={editing}
              onEdit={(t) => {
                update(t.id, t);
                setEditing(null);
                setFormOpen(false);
              }}
              open={formOpen || !!editing}
              onOpenChange={(open) => {
                setFormOpen(open);
                if (!open) setEditing(null);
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
            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground"
          >
            <Wallet className="h-3.5 w-3.5" />
            Minha conta
          </Link>
          <Link
            to="/cartao-alimentacao"
            className="nav-tab-active inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-primary"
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
          <StatementImport ref={sheetRef} onBusy={setImportBusy} defaultModule="meal" targets={{
            account: { existing: account.transactions, expenseCategories: expenseCategoryOptions(customCategories, ""), incomeCategories: INCOME_CATEGORIES,
              onSave: (recs) => account.addMany(recs as Omit<Transaction, "id">[]) },
            meal: { existing: transactions, expenseCategories: [], incomeCategories: [],
              onSave: (recs) => addMany(recs as Omit<MealCardTransaction, "id">[]) },
          }} />
          <ImportMenu busy={importBusy} onSpreadsheet={() => sheetRef.current?.pick()} />
          <ExportMenu monthDisabled={monthTx.length === 0} allDisabled={transactions.length === 0}
            onMonth={() => exportMeal(monthTx, `cartao-alimentacao-${year}-${String(month + 1).padStart(2, "0")}.csv`)}
            onAll={() => exportMeal(transactions, "cartao-alimentacao-completo.csv")} />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Card data-accent="income">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="metric-icon rounded-full bg-income/10 p-2">
                <ArrowUpCircle className="h-5 w-5 text-income" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Receitas</p>
                <p className="text-lg font-semibold text-income">{brl(totalIncome)}</p>
              </div>
            </CardContent>
          </Card>
          <Card data-accent="expense">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="metric-icon rounded-full bg-expense/10 p-2">
                <ArrowDownCircle className="h-5 w-5 text-expense" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Despesas</p>
                <p className="text-lg font-semibold text-expense">{brl(totalExpense)}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="metric-icon rounded-full bg-primary/10 p-2">
                <CalendarClock className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Saldo Anterior</p>
                <p
                  className={`text-lg font-semibold ${
                    previousBalance >= 0 ? "text-income" : "text-expense"
                  }`}
                >
                  {brl(previousBalance)}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="metric-icon rounded-full bg-primary/10 p-2">
                <Wallet className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Saldo</p>
                <p
                  className={`text-lg font-semibold ${
                    balance >= 0 ? "text-income" : "text-expense"
                  }`}
                >
                  {brl(balance)}
                </p>
                <p className="text-[11px] text-muted-foreground">Inclui saldo anterior</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <ListFilters search={search} onSearch={setSearch} />

        <div className="grid gap-4 md:grid-cols-2">
          <TransactionList
            title="Receitas"
            variant="income"
            items={incomes.filter((t) => matchesSearch(t.description, search))}
            total={totalIncome}
            onRemove={removeWithUndo}
            onEdit={setEditing}
          />
          <TransactionList
            title="Despesas"
            variant="expense"
            items={expenses.filter((t) => matchesSearch(t.description, search))}
            total={totalExpense}
            onRemove={removeWithUndo}
            onEdit={setEditing}
          />
        </div>

        <p className="text-center text-xs text-muted-foreground">
          {monthTx.length} lançamento{monthTx.length === 1 ? "" : "s"} em{" "}
          <span className="capitalize">{monthLabel(year, month)}</span>
        </p>

        <TotalSummary income={totalIncomeAll} expense={totalExpenseAll} />

        <p className="text-center text-[10px] text-muted-foreground/60">
          App criado por Aurélio Fernando
        </p>
      </main>
    </div>
  );
}
