
CREATE TABLE public.meal_card_transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('income','expense')),
  description text NOT NULL,
  amount numeric NOT NULL,
  date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.meal_card_transactions TO authenticated;
GRANT ALL ON public.meal_card_transactions TO service_role;

ALTER TABLE public.meal_card_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own meal card tx"
  ON public.meal_card_transactions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own meal card tx"
  ON public.meal_card_transactions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own meal card tx"
  ON public.meal_card_transactions FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own meal card tx"
  ON public.meal_card_transactions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
