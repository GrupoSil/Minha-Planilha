ALTER TABLE public.push_subscriptions ADD COLUMN IF NOT EXISTS remind_days_before smallint NOT NULL DEFAULT 1;
ALTER TABLE public.push_subscriptions ADD COLUMN IF NOT EXISTS notify_overdue boolean NOT NULL DEFAULT true;
ALTER TABLE public.push_subscriptions ADD CONSTRAINT push_subscriptions_remind_days_check CHECK (remind_days_before IN (0, 1, 3));
SELECT cron.unschedule('auto-mark-scheduled-as-paid');
SELECT cron.schedule('auto-mark-scheduled-as-paid', '30 11 * * *', $$UPDATE public.transactions SET status = 'paid' WHERE type = 'expense' AND status = 'scheduled' AND date <= (now() AT TIME ZONE 'America/Sao_Paulo')::date$$);