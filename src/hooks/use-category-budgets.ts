import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

/** Metas mensais de gasto por categoria, salvas na conta. */
export function useCategoryBudgets() {
  const { user } = useAuth();
  const [budgets, setBudgets] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!user) { setBudgets({}); return; }
    let cancelled = false;
    supabase.from("category_budgets").select("category, monthly_limit").eq("user_id", user.id).then(({ data, error }) => {
      if (cancelled) return;
      if (error) { console.error("Failed to load budgets", error); return; }
      setBudgets(Object.fromEntries((data ?? []).map((r) => [r.category, Number(r.monthly_limit)])));
    });
    return () => { cancelled = true; };
  }, [user]);

  const setBudget = useCallback(async (category: string, limit: number | null) => {
    if (!user) throw new Error("Entre na sua conta.");
    const { error } = limit === null
      ? await supabase.from("category_budgets").delete().eq("user_id", user.id).eq("category", category)
      : await supabase.from("category_budgets").upsert({ user_id: user.id, category, monthly_limit: limit }, { onConflict: "user_id,category" });
    if (error) { console.error("Budget save failed", error); throw new Error("Não foi possível salvar a meta."); }
    setBudgets((prev) => {
      const next = { ...prev };
      if (limit === null) delete next[category]; else next[category] = limit;
      return next;
    });
  }, [user]);

  return { budgets, setBudget };
}
