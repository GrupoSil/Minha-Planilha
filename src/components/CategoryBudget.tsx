import { useState } from "react";
import { Target } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { brl } from "@/lib/format";
import { budgetProgress, parseLimit } from "@/lib/budget";

const barColor = { ok: "bg-income", warning: "bg-amber-500", over: "bg-expense" } as const;
const textColor = { ok: "text-muted-foreground", warning: "text-amber-600 dark:text-amber-400", over: "text-expense" } as const;

interface Props { category: string; spent: number; limit?: number; onSave: (category: string, limit: number | null) => Promise<void> }

/** Barra gasto/meta abaixo de cada categoria, com edição da meta mensal. */
export function CategoryBudget({ category, spent, limit, onSave }: Props) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(next: number | null) {
    setSaving(true);
    try { await onSave(category, next); setEditing(false); toast.success(next === null ? "Meta removida" : "Meta salva"); }
    catch { toast.error("Não foi possível salvar a meta."); }
    finally { setSaving(false); }
  }

  if (editing) {
    return (
      <form className="flex flex-wrap items-center gap-2 px-2 pb-2" onSubmit={(e) => { e.preventDefault(); const n = parseLimit(value); if (n === null) { toast.error("Informe um valor maior que zero."); return; } void save(n); }}>
        <Input autoFocus inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Meta mensal (R$)" aria-label={`Meta mensal de ${category}`} className="h-8 w-36" />
        <Button type="submit" size="sm" disabled={saving}>Salvar</Button>
        {limit !== undefined && <Button type="button" size="sm" variant="ghost" disabled={saving} onClick={() => void save(null)}>Remover meta</Button>}
        <Button type="button" size="sm" variant="ghost" disabled={saving} onClick={() => setEditing(false)}>Cancelar</Button>
      </form>
    );
  }

  const openEdit = () => { setValue(limit ? String(limit).replace(".", ",") : ""); setEditing(true); };
  if (limit === undefined) {
    return (
      <div className="px-2 pb-2">
        <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs text-muted-foreground" onClick={openEdit}>
          <Target className="mr-1 h-3.5 w-3.5" />Definir meta
        </Button>
      </div>
    );
  }
  const { percent, level } = budgetProgress(spent, limit);
  return (
    <div className="space-y-1 px-2 pb-2">
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`Meta de ${category}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(percent))}>
        <div className={`h-full rounded-full ${barColor[level]}`} style={{ width: `${Math.min(100, percent)}%` }} />
      </div>
      <button type="button" onClick={openEdit} className={`text-[11px] tabular-nums ${textColor[level]} hover:underline`}>
        {brl(spent)} de {brl(limit)} ({Math.round(percent)}%){level === "over" ? " · meta estourada" : level === "warning" ? " · perto do limite" : ""}
      </button>
    </div>
  );
}
