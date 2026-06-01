## Plano: status das despesas + dois saldos

### Comportamento

- Toda despesa passa a ter um **status**: `Paga` ou `Agendada` (definido no formulário; padrão = Paga).
- **Saldo Atual em Conta** = Receitas do mês − despesas **pagas** do mês.
- **Saldo Futuro** = Receitas do mês − **todas** as despesas do mês (pagas + agendadas).
- O card "Saldo" sai do bloco de resumo no topo. O topo passa a mostrar só **Receitas** e **Despesas** (em 2 colunas).
- Abaixo do quadro de Receitas/Despesas, dois novos cards lado a lado: **Saldo Atual em Conta** e **Saldo Futuro**.
- Receitas continuam contando integralmente (sem status), conforme o esboço.

### Mudanças no formulário (`TransactionForm`)

- Quando o tipo for **Despesa**, exibir um seletor de status: `Paga` / `Agendada` (padrão `Paga`).
- Quando o tipo for **Receita**, o seletor não aparece.
- Validação Zod: `status` obrigatório quando `type === "expense"`.

### Mudanças na lista de despesas (`TransactionList`)

- Cada item de despesa mostra um badge "Paga" (neutro/verde) ou "Agendada" (âmbar).
- Permitir alternar o status com um clique no badge (toggle rápido), para facilitar marcar como paga depois.

### Modelo de dados

- `Transaction` ganha campo opcional `status?: "paid" | "scheduled"` (usado só em despesas).
- Migração leve no hook: ao carregar do `localStorage`, despesas sem `status` são tratadas como `"paid"` (compatibilidade com lançamentos antigos).
- Novo método `updateStatus(id, status)` no `useTransactions`.

### Resumo / saldos

- `SummaryCards` passa a renderizar apenas Receitas e Despesas (2 colunas).
- Novo componente `BalanceCards` (ou seção dentro de `index.tsx`) com:
  - Saldo Atual em Conta (verde se ≥ 0, vermelho se < 0)
  - Saldo Futuro (mesma regra de cor)
- Posição: logo após o grid `Receitas | Despesas`, antes do rodapé com contagem.
- Rodapé passa a mostrar saldo atual e saldo futuro (substituindo o "Saldo" único).

### CSV

- Exportação ganha coluna **Status** para despesas (vazio para receitas).

### Arquivos afetados

- `src/hooks/use-transactions.ts` — tipo `Transaction`, migração, `updateStatus`.
- `src/components/TransactionForm.tsx` — seletor de status para despesas.
- `src/components/TransactionList.tsx` — badge de status com toggle.
- `src/components/SummaryCards.tsx` — remover card Saldo (vira 2 colunas).
- `src/components/BalanceCards.tsx` — novo, com Saldo Atual e Saldo Futuro.
- `src/routes/index.tsx` — calcular os dois saldos, reposicionar e ajustar CSV/rodapé.
