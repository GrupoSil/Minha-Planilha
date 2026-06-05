import { Card, CardContent } from "@/components/ui/card";
import { brl } from "@/lib/format";
import { Wallet, CalendarClock, History } from "lucide-react";

interface Props {
  previous: number;
  current: number;
  future: number;
}

export function BalanceCards({ previous, current, future }: Props) {
  const cls = (v: number) => (v >= 0 ? "text-income" : "text-expense");

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Card>
        <CardContent className="flex items-center gap-3 p-4">
          <div className="rounded-full bg-primary/10 p-2">
            <History className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Saldo Anterior</p>
            <p className={`text-lg font-semibold ${cls(previous)}`}>{brl(previous)}</p>
            <p className="text-[11px] text-muted-foreground">
              Acumulado até o mês anterior
            </p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex items-center gap-3 p-4">
          <div className="rounded-full bg-primary/10 p-2">
            <Wallet className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Saldo Atual em Conta</p>
            <p className={`text-lg font-semibold ${cls(current)}`}>{brl(current)}</p>
            <p className="text-[11px] text-muted-foreground">
              Inclui anterior + pagas do mês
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
              Inclui anterior + agendadas
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

