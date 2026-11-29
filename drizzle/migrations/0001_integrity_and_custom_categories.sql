ALTER TABLE public.meal_card_transactions ADD CONSTRAINT meal_card_transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS meal_card_transactions_user_date_idx ON public.meal_card_transactions (user_id, date);
ALTER TABLE public.transactions ADD CONSTRAINT transactions_amount_positive CHECK (amount > 0);
ALTER TABLE public.meal_card_transactions ADD CONSTRAINT meal_card_transactions_amount_positive CHECK (amount > 0);
ALTER TABLE public.transactions ADD CONSTRAINT transactions_expense_kind_check CHECK (expense_kind IS NULL OR expense_kind IN ('direta','indireta'));

CREATE TABLE public.custom_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX custom_categories_user_name_idx ON public.custom_categories (user_id, lower(name));
GRANT SELECT, INSERT, DELETE ON public.custom_categories TO authenticated;
GRANT ALL ON public.custom_categories TO service_role;
ALTER TABLE public.custom_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own categories select" ON public.custom_categories FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "own categories insert" ON public.custom_categories FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own categories delete" ON public.custom_categories FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);