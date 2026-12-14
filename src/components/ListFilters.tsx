import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const ALL_CATEGORIES = "__all__";

interface Props {
  search: string;
  onSearch: (v: string) => void;
  category?: string;
  onCategory?: (v: string) => void;
  categories?: string[];
}

export function ListFilters({ search, onSearch, category, onCategory, categories }: Props) {
  return (
    <div className="surface-panel grid gap-2 rounded-xl p-3 sm:grid-cols-[minmax(0,1fr)_16rem]">
      <div className="relative min-w-0">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Buscar por descrição"
          aria-label="Buscar por descrição"
          className="pl-9"
        />
      </div>
      {onCategory && categories && (
        <Select value={category} onValueChange={onCategory}>
          <SelectTrigger aria-label="Filtrar por categoria"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_CATEGORIES}>Todas as categorias</SelectItem>
            {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}

export function matchesSearch(description: string, search: string) {
  const q = search.trim().toLocaleLowerCase("pt-BR");
  return !q || description.toLocaleLowerCase("pt-BR").includes(q);
}
