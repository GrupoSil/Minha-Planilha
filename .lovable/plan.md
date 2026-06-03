## Plano: marcar despesas agendadas como pagas automaticamente na data

Abordagem híbrida: cron diário no backend + verificação no cliente ao abrir o app.

### 1. Cron diário (backend)

- Habilitar extensões `pg_cron` e `pg_net` (se ainda não estiverem).
- Criar job que roda todo dia às 00:05 (horário do servidor) executando:
  ```sql
  UPDATE public.transactions
  SET status = 'paid'
  WHERE type = 'expense'
    AND status = 'scheduled'
    AND date <= CURRENT_DATE;
  ```
- Job 100% SQL — sem necessidade de endpoint HTTP, server function ou secret extra.

### 2. Verificação no cliente

- Em `src/hooks/use-transactions.ts`, logo após `fetchAll` carregar as transações do usuário, rodar um update local:
  - Identificar despesas com `status === "scheduled"` e `date <= hoje`.
  - Se houver alguma, executar um `UPDATE` no Supabase filtrando por `user_id`, `type='expense'`, `status='scheduled'` e `date <= hoje`.
  - Atualizar o estado local refletindo `status = "paid"` nessas transações.
- Garante que o usuário vê o status correto mesmo se entrar antes do cron rodar, ou se o cron falhar.

### Arquivos afetados

- `src/hooks/use-transactions.ts` — adicionar a verificação/auto-update no cliente após o fetch.
- Migration / cron job — criar via ferramenta de banco (cron usa `insert` tool, não migration, pois é dado e não schema).

### Comportamento esperado

- Despesa criada com data futura e status "Agendada" continua aparecendo como agendada.
- Quando chega o dia (ou passa), na próxima abertura do app (ou no próximo ciclo do cron) ela passa automaticamente para "Paga".
- O usuário ainda pode alternar manualmente o status a qualquer momento clicando no badge.
