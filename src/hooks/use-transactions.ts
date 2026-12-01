import { todaySaoPaulo } from "@/lib/format";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { EXPENSE_CATEGORIES } from "@/lib/expense-categories";
export { EXPENSE_CATEGORIES } from "@/lib/expense-categories";

export type TransactionType = "income" | "expense";
export type ExpenseStatus = "paid" | "scheduled";
export type ExpenseKind = "direta" | "indireta";

export interface Transaction {
  id: string;
  type: TransactionType;
  description: string;
  amount: number;
  category: string;
  date: string; // ISO yyyy-mm-dd
  status?: ExpenseStatus; // only for expenses
  kind?: ExpenseKind; // only for expenses
  recurrenceGroupId?: string | null;
}

const STORAGE_KEY = "mpf:transactions";
const MIGRATED_KEY = "mpf:migrated";

export const INCOME_CATEGORIES = ["Salário", "Outras Receitas"];

export const DEFAULT_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

function rowToTransaction(r: {
  id: string;
  type: string;
  description: string;
  amount: number | string;
  category: string;
  date: string;
  status: string | null;
  expense_kind: string | null;
  recurrence_group_id?: string | null;
}): Transaction {
  const t: Transaction = {
    id: r.id,
    type: r.type as TransactionType,
    description: r.description,
    amount: typeof r.amount === "string" ? parseFloat(r.amount) : r.amount,
    category: r.category,
    date: r.date,
    recurrenceGroupId: r.recurrence_group_id ?? null,
  };
  if (t.type === "expense") {
    t.status = (r.status as ExpenseStatus | null) ?? "paid";
    t.kind = (r.expense_kind as ExpenseKind | null) ?? "direta";
  }
  return t;
}

export function useTransactions() {
  const { user, loading: authLoading } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async (uid: string) => {
    const today = todaySaoPaulo();
    // Auto-promove despesas agendadas já vencidas; as do dia passam às 8h30 pela tarefa diária, depois do aviso das 8h
    await supabase
      .from("transactions")
      .update({ status: "paid" })
      .eq("user_id", uid)
      .eq("type", "expense")
      .eq("status", "scheduled")
      .lt("date", today);

    const PAGE = 1000;
    const data: Parameters<typeof rowToTransaction>[0][] = [];
    let error: unknown = null;
    for (let from = 0; ; from += PAGE) {
      const res = await supabase
        .from("transactions")
        .select("id, type, description, amount, category, date, status, expense_kind, recurrence_group_id")
        .eq("user_id", uid)
        .order("date", { ascending: false })
        .order("id", { ascending: true })
        .range(from, from + PAGE - 1);
      if (res.error) { error = res.error; break; }
      data.push(...(res.data ?? []));
      if (!res.data || res.data.length < PAGE) break;
    }
    if (error) {
      console.error("Failed to load transactions", error);
      return;
    }
    setTransactions(data.map(rowToTransaction));
  }, []);

  // Migrate localStorage data on first login
  useEffect(() => {
    if (!user) return;
    const migratedFlag = `${MIGRATED_KEY}:${user.id}`;
    if (window.localStorage.getItem(migratedFlag)) return;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(migratedFlag, "1");
      return;
    }
    try {
      const parsed = JSON.parse(raw) as Transaction[];
      if (!Array.isArray(parsed) || parsed.length === 0) {
        window.localStorage.setItem(migratedFlag, "1");
        return;
      }
      const rows = parsed.map((t) => ({
        user_id: user.id,
        type: t.type,
        description: t.description,
        amount: t.amount,
        category: t.category,
        date: t.date,
        status: t.type === "expense" ? (t.status ?? "paid") : null,
      }));
      supabase
        .from("transactions")
        .insert(rows)
        .then(({ error }) => {
          if (error) {
            console.error("Migration failed", error);
            return;
          }
          window.localStorage.setItem(migratedFlag, "1");
          window.localStorage.removeItem(STORAGE_KEY);
          fetchAll(user.id);
        });
    } catch (e) {
      console.error("Migration parse failed", e);
      window.localStorage.setItem(migratedFlag, "1");
    }
  }, [user, fetchAll]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setTransactions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchAll(user.id).finally(() => setLoading(false));
  }, [user, authLoading, fetchAll]);

  const add = useCallback(
    async (t: Omit<Transaction, "id">) => {
      if (!user) throw new Error("Entre na sua conta para salvar.");
      const payload = {
        user_id: user.id,
        type: t.type,
        description: t.description,
        amount: t.amount,
        category: t.category,
        date: t.date,
        status: t.type === "expense" ? (t.status ?? "paid") : null,
        expense_kind: t.type === "expense" ? (t.kind ?? "direta") : null,
        recurrence_group_id: t.recurrenceGroupId ?? null,
      };
      const { data, error } = await supabase
        .from("transactions")
        .insert(payload)
        .select("id, type, description, amount, category, date, status, expense_kind, recurrence_group_id")
        .single();
      if (error || !data) {
        console.error("Insert failed", error);
        throw new Error("Não foi possível salvar a despesa.");
      }
      setTransactions((prev) => [rowToTransaction(data), ...prev]);
    },
    [user],
  );

  /** Insere vários lançamentos de uma vez (ex.: repetir despesas fixas no mês seguinte). */
  const addMany = useCallback(
    async (list: Omit<Transaction, "id">[]) => {
      if (!user) throw new Error("Entre na sua conta para salvar.");
      const rows = list.map((t) => ({
        user_id: user.id,
        type: t.type,
        description: t.description,
        amount: t.amount,
        category: t.category,
        date: t.date,
        status: t.type === "expense" ? (t.status ?? "paid") : null,
        expense_kind: t.type === "expense" ? (t.kind ?? "direta") : null,
      }));
      const { data, error } = await supabase
        .from("transactions")
        .insert(rows)
        .select("id, type, description, amount, category, date, status, expense_kind, recurrence_group_id");
      if (error || !data) {
        console.error("Insert failed", error);
        throw new Error("Não foi possível salvar os lançamentos.");
      }
      setTransactions((prev) => [...data.map(rowToTransaction), ...prev]);
    },
    [user],
  );

  const remove = useCallback(async (id: string) => {
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error) {
      console.error("Delete failed", error);
      return false;
    }
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    return true;
  }, []);

  const updateStatus = useCallback(async (id: string, status: ExpenseStatus) => {
    const { error } = await supabase
      .from("transactions")
      .update({ status })
      .eq("id", id);
    if (error) {
      console.error("Update failed", error);
      return;
    }
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status } : t)),
    );
  }, []);

  const update = useCallback(
    async (id: string, patch: Partial<Omit<Transaction, "id">>) => {
      const { kind, recurrenceGroupId: _g, ...rest } = patch;
      const dbPatch = {
        ...rest,
        ...(patch.type === "income" ? { status: null, expense_kind: null } : {}),
        ...(kind !== undefined ? { expense_kind: kind } : {}),
      } satisfies Partial<{
        type: string;
        description: string;
        amount: number;
        category: string;
        date: string;
        status: string | null;
        expense_kind: string | null;
      }>;
      const { error } = await supabase
        .from("transactions")
        .update(dbPatch)
        .eq("id", id);
      if (error) {
        console.error("Update failed", error);
        throw new Error("Não foi possível atualizar o lançamento.");
      }
      setTransactions((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      );
    },
    [],
  );

  return { transactions, add, addMany, remove, update, updateStatus, loading };
}
