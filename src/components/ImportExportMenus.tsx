import type { ReactNode } from "react";
import { ChevronDown, Download, FileSpreadsheet, FileUp, LoaderCircle, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function Menu({ label, icon, busy, children }: { label: string; icon: ReactNode; busy?: boolean; children: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={busy}>
          {busy ? <LoaderCircle className="mr-1 h-4 w-4 animate-spin motion-reduce:animate-none" /> : icon}
          {busy ? "Lendo…" : label}
          <ChevronDown className="ml-1 h-3.5 w-3.5 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">{children}</DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Um único botão "Importar": comprovante (quando houver) e planilha CSV/Excel. */
export function ImportMenu({ onReceipt, onSpreadsheet, busy }: { onReceipt?: () => void; onSpreadsheet: () => void; busy?: boolean }) {
  return (
    <Menu label="Importar" icon={<Upload className="mr-1 h-4 w-4" />} busy={busy}>
      {onReceipt && (
        <DropdownMenuItem onSelect={onReceipt}>
          <FileUp className="mr-2 h-4 w-4" /> Comprovante (PDF ou imagem)
        </DropdownMenuItem>
      )}
      <DropdownMenuItem onSelect={onSpreadsheet}>
        <FileSpreadsheet className="mr-2 h-4 w-4" /> Planilha (CSV ou Excel)
      </DropdownMenuItem>
    </Menu>
  );
}

/** Um único botão "Exportar": mês exibido ou todos os lançamentos. */
export function ExportMenu({ onMonth, onAll, monthDisabled, allDisabled }: { onMonth: () => void; onAll: () => void; monthDisabled?: boolean; allDisabled?: boolean }) {
  return (
    <Menu label="Exportar" icon={<Download className="mr-1 h-4 w-4" />}>
      <DropdownMenuItem disabled={monthDisabled} onSelect={onMonth}>Mês exibido (CSV)</DropdownMenuItem>
      <DropdownMenuItem disabled={allDisabled} onSelect={onAll}>Tudo, todos os meses (CSV)</DropdownMenuItem>
    </Menu>
  );
}
