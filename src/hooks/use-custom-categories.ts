import { useCallback, useState } from "react";

const STORAGE_KEY = "mpf:custom-expense-categories";
const MAX_CATEGORIES = 30;
export const MAX_CATEGORY_LENGTH = 40;

function readStored(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((c): c is string => typeof c === "string" && c.trim().length > 0);
  } catch {
    return [];
  }
}

export function useCustomCategories() {
  const [customCategories, setCustomCategories] = useState<string[]>(readStored);

  const addCategory = useCallback((name: string): string | null => {
    const trimmed = name.trim().replace(/\s+/g, " ");
    if (!trimmed) return null;
    if (trimmed.length > MAX_CATEGORY_LENGTH) return null;
    let created: string | null = null;
    setCustomCategories((prev) => {
      const exists = prev.some((c) => c.localeCompare(trimmed, "pt-BR", { sensitivity: "base" }) === 0);
      if (exists || prev.length >= MAX_CATEGORIES) return prev;
      const next = [...prev, trimmed].sort((a, b) => a.localeCompare(b, "pt-BR"));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      created = trimmed;
      return next;
    });
    return created;
  }, []);

  return { customCategories, addCategory };
}
