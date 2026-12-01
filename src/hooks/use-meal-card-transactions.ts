import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export type MealCardTransactionType = "income" | "expense";

export interface MealCardTransaction {
  id: string;
  type: MealCardTransactionType;
  description: string;
  amount: number;
  date: string; // ISO yyyy-mm-dd
}

function rowToTransaction(r: {
  id: string;
  type: string;
  description: string;
  amount: number | string;
  date: string;
}): MealCardTransaction {
  return {
    id: r.id,
    type: r.type as MealCardTransactionType,
    description: r.description,
    amount: typeof r.amount === "string" ? parseFloat(r.amount) : r.amount,
    date: r.date,
  };
}

export function useMealCardTransactions() {
  const { user, loading: authLoading } = useAuth();
  const [transactions, setTransactions] = useState<MealCardTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async (uid: string) => {
    const PAGE = 1000;
    const data: Parameters<typeof rowToTransaction>[0][] = [];
    let error: unknown = null;
    for (let from = 0; ; from += PAGE) {
      const res = await supabase
        .from("meal_card_transactions")
        .select("id, type, description, amount, date")
        .eq("user_id", uid)
        .order("date", { ascending: false })
        .order("id", { ascending: true })
        .range(from, from + PAGE - 1);
      if (res.error) { error = res.error; break; }
      data.push(...(res.data ?? []));
      if (!res.data || res.data.length < PAGE) break;
    }
    if (error) {
      console.error("Failed to load meal card transactions", error);
      return;
    }
    setTransactions(data.map(rowToTransaction));
  }, []);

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
    async (t: Omit<MealCardTransaction, "id">) => {
      if (!user) return;
      const { data, error } = await supabase
        .from("meal_card_transactions")
        .insert({
          user_id: user.id,
          type: t.type,
          description: t.description,
          amount: t.amount,
          date: t.date,
        })
        .select("id, type, description, amount, date")
        .single();
      if (error || !data) {
        console.error("Insert failed", error);
        throw new Error("Não foi possível salvar o lançamento.");
      }
      setTransactions((prev) => [rowToTransaction(data), ...prev]);
    },
    [user],
  );

  /** Insere vários lançamentos de uma vez (importação de planilha). */
  const addMany = useCallback(
    async (list: Omit<MealCardTransaction, "id">[]) => {
      if (!user) throw new Error("Entre na sua conta para salvar.");
      const { data, error } = await supabase
        .from("meal_card_transactions")
        .insert(list.map((t) => ({ user_id: user.id, type: t.type, description: t.description, amount: t.amount, date: t.date })))
        .select("id, type, description, amount, date");
      if (error || !data) {
        console.error("Insert failed", error);
        throw new Error("Não foi possível salvar os lançamentos.");
      }
      setTransactions((prev) => [...data.map(rowToTransaction), ...prev]);
    },
    [user],
  );

  const remove = useCallback(async (id: string) => {
    const { error } = await supabase
      .from("meal_card_transactions")
      .delete()
      .eq("id", id);
    if (error) {
      console.error("Delete failed", error);
      return false;
    }
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    return true;
  }, []);

  const update = useCallback(
    async (id: string, patch: Partial<Omit<MealCardTransaction, "id">>) => {
      const { error } = await supabase
        .from("meal_card_transactions")
        .update(patch)
        .eq("id", id);
      if (error) {
        console.error("Update failed", error);
        return;
      }
      setTransactions((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      );
    },
    [],
  );

  return { transactions, add, addMany, remove, update, loading };
}
