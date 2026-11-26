export const EXPENSE_CATEGORIES = [
  "Recarga Celular", "Cartão de Crédito", "Condomínio", "Plano de Saúde", "Remédios",
  "Energia Elétrica", "Internet", "DAS MEI", "Combustível", "Impostos", "Compras",
  "Manutenção", "Cemitério", "Apostas", "Alimentação", "Outras Despesas",
  "Moradia / Aluguel", "Lazer e Passeios", "Assinaturas e Streaming",
  "Educação e Cursos", "Cuidados Pessoais", "Investimentos e Reserva",
];

// Names, not monthly rankings, determine colors so comparisons stay recognizable.
export function spendingColor(category: string): string {
  const index = EXPENSE_CATEGORIES.indexOf(category);
  const hash = [...category].reduce((value, character) => (value * 31 + character.charCodeAt(0)) >>> 0, 0);
  return `var(--spending-${(index >= 0 ? index : hash) % 16 + 1})`;
}

export function expenseCategoryOptions(custom: string[], selected: string): string[] {
  const names = [...EXPENSE_CATEGORIES, ...custom, ...(selected ? [selected] : [])];
  const seen = new Set<string>();
  return names.filter((name) => {
    const key = name.toLocaleLowerCase("pt-BR");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a, b) => a.localeCompare(b, "pt-BR"));
}