import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthLabel } from "@/lib/format";

interface Props {
  year: number;
  month: number; // 0-11
  onChange: (year: number, month: number) => void;
}

export function MonthFilter({ year, month, onChange }: Props) {
  const shift = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    onChange(d.getFullYear(), d.getMonth());
  };
  return (
    <div className="control-inset flex items-center gap-2 rounded-lg border border-input bg-card p-1">
      <Button size="icon" variant="ghost" onClick={() => shift(-1)} aria-label="Mês anterior">
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <span className="min-w-[140px] text-center text-sm font-medium capitalize">
        {monthLabel(year, month)}
      </span>
      <Button size="icon" variant="ghost" onClick={() => shift(1)} aria-label="Próximo mês">
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
