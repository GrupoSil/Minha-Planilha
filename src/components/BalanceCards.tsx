import { Card, CardContent } from "@/components/ui/card";
import { brl } from "@/lib/format";
import { Wallet, CalendarClock } from "lucide-react";

interface Props {
  current: number;
  future: number;
}

export function BalanceCards({ current, future }: Props) {
  const cls = (v: number) => (v >= 0 ? "text-income" : "text-expense");

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Card>
        <CardContent className="flex items-center gap-3 p-4">
          <div className="rounded-full bg-primary/10 p-2">
            <Wallet className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Saldo Atual em Conta</p>
            <p className={`text-lg font-semibold ${cls(current)}`}>{brl(current)}</p>
            <p className="text-[11px] text-muted-foreground">
              Receitas − despesas pagas
            </p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex items-center gap-3 p-4">
          <div className="rounded-full bg-primary/10 p-2">
            <CalendarClock className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Saldo Futuro</p>
            <p className={`text-lg font-semibold ${cls(future)}`}>{brl(future)}</p>
            <p className="text-[11px] text-muted-foreground">
              Inclui despesas agendadas
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
