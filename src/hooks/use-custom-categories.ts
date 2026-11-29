import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

const STORAGE_KEY = "mpf:custom-expense-categories";
const MAX_CATEGORIES = 30;
export const MAX_CATEGORY_LENGTH = 40;

const same = (a: string, b: string) => a.localeCompare(b, "pt-BR", { sensitivity: "base" }) === 0;
const sortPt = (list: string[]) => [...list].sort((a, b) => a.localeCompare(b, "pt-BR"));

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

/** Categorias personalizadas salvas na conta (aparecem em todos os aparelhos). */
export function useCustomCategories() {
  const { user } = useAuth();
  const [customCategories, setCustomCategories] = useState<string[]>([]);

  useEffect(() => {
    if (!user) { setCustomCategories([]); return; }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.from("custom_categories").select("name").eq("user_id", user.id);
      if (error) { console.error("Failed to load categories", error); return; }
      let names = (data ?? []).map((r) => r.name);
      // Migra uma vez as categorias antigas do aparelho, sem duplicar
      const local = readStored();
      const missing = local
        .map((c) => c.trim().replace(/\s+/g, " ").slice(0, MAX_CATEGORY_LENGTH))
        .filter((c, i, arr) => c && !names.some((n) => same(n, c)) && arr.findIndex((x) => same(x, c)) === i);
      if (missing.length) {
        const { error: insErr } = await supabase.from("custom_categories").insert(missing.map((name) => ({ user_id: user.id, name })));
        if (!insErr) { names = [...names, ...missing]; window.localStorage.removeItem(STORAGE_KEY); }
        else console.error("Category migration failed", insErr);
      } else if (local.length) window.localStorage.removeItem(STORAGE_KEY);
      if (!cancelled) setCustomCategories(sortPt(names));
    })();
    return () => { cancelled = true; };
  }, [user]);

  const addCategory = useCallback((name: string): string | null => {
    const trimmed = name.trim().replace(/\s+/g, " ");
    if (!trimmed || trimmed.length > MAX_CATEGORY_LENGTH || !user) return null;
    if (customCategories.some((c) => same(c, trimmed)) || customCategories.length >= MAX_CATEGORIES) return null;
    setCustomCategories((prev) => sortPt([...prev, trimmed]));
    supabase.from("custom_categories").insert({ user_id: user.id, name: trimmed }).then(({ error }) => {
      if (error) {
        console.error("Category insert failed", error);
        setCustomCategories((prev) => prev.filter((c) => c !== trimmed));
      }
    });
    return trimmed;
  }, [user, customCategories]);

  return { customCategories, addCategory };
}
