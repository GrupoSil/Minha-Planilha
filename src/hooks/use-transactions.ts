import { useEffect, useState, useCallback } from "react";

export type TransactionType = "income" | "expense";
export type ExpenseStatus = "paid" | "scheduled";

export interface Transaction {
  id: string;
  type: TransactionType;
  description: string;
  amount: number;
  category: string;
  date: string; // ISO yyyy-mm-dd
  status?: ExpenseStatus; // only for expenses
}

const STORAGE_KEY = "mpf:transactions";

export const INCOME_CATEGORIES = [
  "Salário",
  "Outras Receitas",
];

export const EXPENSE_CATEGORIES = [
  "Recarga Celular",
  "Cartão de Crédito",
  "Condomínio",
  "Plano de Saúde",
  "Remédios",
  "Energia Elétrica",
  "Internet",
  "DAS MEI",
  "Combustível",
  "Impostos",
  "Compras",
  "Manutenção",
  "Cemitério",
  "Apostas",
  "Alimentação",
  "Outras Despesas",
];

export const DEFAULT_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

function load(): Transaction[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Transaction[];
    // Migration: expenses without status default to "paid"
    return parsed.map((t) =>
      t.type === "expense" && !t.status ? { ...t, status: "paid" } : t,
    );
  } catch {
    return [];
  }
}

export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setTransactions(load());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  }, [transactions, hydrated]);

  const add = useCallback((t: Omit<Transaction, "id">) => {
    setTransactions((prev) => [
      { ...t, id: crypto.randomUUID() },
      ...prev,
    ]);
  }, []);

  const remove = useCallback((id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateStatus = useCallback((id: string, status: ExpenseStatus) => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status } : t)),
    );
  }, []);

  const update = useCallback((id: string, patch: Partial<Omit<Transaction, "id">>) => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    );
  }, []);

  return { transactions, add, remove, update, updateStatus };
}
