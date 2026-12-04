-- Renewal check-in also records weight so providers can compare it with the
-- starting BMI from intake. Height stays the intake height when one is on file.

ALTER TABLE public.renewal_checkins
  ADD COLUMN IF NOT EXISTS weight_kg numeric,
  ADD COLUMN IF NOT EXISTS height_cm numeric,
  ADD COLUMN IF NOT EXISTS bmi numeric,
  ADD COLUMN IF NOT EXISTS baseline_weight_kg numeric,
  ADD COLUMN IF NOT EXISTS baseline_bmi numeric,
  ADD COLUMN IF NOT EXISTS previous_weight_kg numeric,
  ADD COLUMN IF NOT EXISTS previous_bmi numeric;
