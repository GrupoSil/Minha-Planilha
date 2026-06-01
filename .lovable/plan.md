## Minha Planilha Financeira

App simples para cadastrar receitas e despesas, com visualização lado a lado e controle por mês. Tudo salvo localmente no navegador (sem login).

### Funcionalidades
- Cadastrar lançamento: tipo (receita/despesa), descrição, valor, categoria, data
- Categorias pré-definidas (Salário, Alimentação, Moradia, Transporte, Lazer, Saúde, Outros) — editáveis
- Tela principal em 2 colunas: **Receitas** (verde) e **Despesas** (vermelho)
- Cards de resumo no topo: Total de Receitas, Total de Despesas, Saldo
- Filtro por mês (navegação ‹ Mês/Ano ›)
- Excluir lançamento
- Exportar CSV do mês selecionado

### Visual
Estilo claro e limpo, baseado na paleta escolhida:
- Fundo `#fafbfc`, superfícies `#e8ecf1`
- Azul `#3b82f6` (primário / ações)
- Verde `#10b981` (receitas / saldo positivo)
- Vermelho para despesas
- Tipografia Inter, cantos arredondados suaves, cards com leve sombra

### Estrutura técnica
- Rota única `/` (`src/routes/index.tsx`)
- Componentes: `SummaryCards`, `MonthFilter`, `TransactionForm` (dialog), `TransactionList` (coluna receitas/despesas)
- Hook `useTransactions` com persistência em `localStorage` (chave `mpf:transactions`)
- Tipos: `Transaction { id, type: 'income'|'expense', description, amount, category, date }`
- Validação com `zod` no formulário
- Export CSV via Blob download
- Tokens de cor adicionados em `src/styles.css` (semânticos: `--income`, `--expense`)
- Usa componentes shadcn já disponíveis (Card, Dialog, Button, Input, Select, Tabs)

Sem backend — dados ficam só no seu navegador.
