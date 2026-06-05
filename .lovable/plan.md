## Objetivo

Criar um novo módulo separado para controlar as receitas e despesas do seu **Cartão Alimentação**, com fluxo mais simples (sem categorias e sem despesa direta/indireta).

## Como vai funcionar

- Novo item de navegação no topo do app para alternar entre:
  - **Painel Principal** (atual — contas/recebíveis com categorias e direta/indireta)
  - **Cartão Alimentação** (novo — simples)
- O Cartão Alimentação terá sua própria página com:
  - Cards de resumo: **Receitas**, **Despesas** e **Saldo**
  - Botão para adicionar lançamento (Receita ou Despesa)
  - Lista de receitas e lista de despesas, com edição e exclusão
  - Filtro por mês/ano (mesmo padrão do painel atual)
- Formulário simplificado: apenas **Tipo** (Receita/Despesa), **Descrição**, **Valor** e **Data**. Sem categoria, sem status, sem direta/indireta.
- Os dados do cartão alimentação ficam **totalmente separados** das contas atuais — não somam no saldo do painel principal.

## Detalhes técnicos

- Nova tabela `meal_card_transactions` no banco (campos: `user_id`, `type` receita/despesa, `description`, `amount`, `date`), com RLS por `auth.uid()` e grants para `authenticated`.
- Nova rota `/cartao-alimentacao` em `src/routes/cartao-alimentacao.tsx` (protegida pelo mesmo gate de auth já existente em `index.tsx`).
- Novo hook `use-meal-card-transactions.ts` espelhando o padrão do `use-transactions.ts`, porém sem `category`, `status` nem `expense_kind`.
- Novo componente de formulário `MealCardTransactionForm.tsx` (versão enxuta do `TransactionForm`).
- Reaproveitamento de `TransactionList`, `SummaryCards` (ou versão simplificada `MealCardSummary`) e `format.ts`.
- Header com navegação entre os dois módulos (Painel / Cartão Alimentação).

## Confirmações antes de implementar

1. Manter os dois módulos **totalmente separados** (saldos não se misturam)? ✔ proposto assim.
2. Quer também o filtro por **mês/ano** no cartão alimentação igual ao painel principal? ✔ proposto assim.
3. Algum campo extra que queira no lançamento do cartão alimentação (ex.: estabelecimento, observação)? Se não disser nada, vou só com Descrição/Valor/Data.
