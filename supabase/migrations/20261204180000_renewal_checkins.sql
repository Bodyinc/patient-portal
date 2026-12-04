-- Short condition update collected before a renewal is processed.
-- An open row (consumed_at is null) is the check-in for the upcoming renewal.
-- The payment trigger consumes it when the renewal order is created.
-- A follow-up charge with no open check-in stays at awaiting_renewal_checkin
-- and is not auto-approved or sent to the pharmacy.

CREATE TABLE IF NOT EXISTS public.renewal_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription_id uuid NOT NULL REFERENCES public.subscriptions(id) ON DELETE CASCADE,
  medicine_id uuid REFERENCES public.medicines(id) ON DELETE SET NULL,
  period_end timestamptz NOT NULL,
  feeling text NOT NULL,
  side_effects text NOT NULL,
  medical_changes text NOT NULL,
  continue_treatment boolean NOT NULL,
  summary text NOT NULL,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS renewal_checkins_one_open
  ON public.renewal_checkins (subscription_id)
  WHERE consumed_at IS NULL;

CREATE INDEX IF NOT EXISTS renewal_checkins_user_medicine_open
  ON public.renewal_checkins (user_id, medicine_id)
  WHERE consumed_at IS NULL;

ALTER TABLE public.medication_requests
  ADD COLUMN IF NOT EXISTS renewal_checkin_id uuid REFERENCES public.renewal_checkins(id) ON DELETE SET NULL;

ALTER TABLE public.renewal_checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "patients read own renewal checkins" ON public.renewal_checkins
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "admins read renewal checkins" ON public.renewal_checkins
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

GRANT ALL ON TABLE public.renewal_checkins TO service_role;
GRANT SELECT ON TABLE public.renewal_checkins TO authenticated;

CREATE OR REPLACE FUNCTION public.create_medication_order_on_payment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub              record;
  v_med              record;
  v_state            text;
  v_state_provider   uuid;
  v_default_provider uuid;
  v_provider         uuid;
  v_variant          uuid;
  v_kind             text;
  v_needs            boolean;
  v_status           text;
  v_req_id           uuid;
  v_await_intake     boolean;
  v_checkin          uuid;
  v_continue         boolean;
  v_summary          text;
BEGIN
  IF NEW.status IS DISTINCT FROM 'succeeded' OR NEW.stripe_subscription_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.stripe_invoice_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.medication_requests WHERE stripe_invoice_id = NEW.stripe_invoice_id
  ) THEN
    RETURN NEW;
  END IF;

  SELECT id, user_id, session_id, package_id, medicine_id, checkout_group_id
    INTO v_sub
    FROM public.subscriptions
    WHERE stripe_subscription_id = NEW.stripe_subscription_id
    ORDER BY created_at DESC
    LIMIT 1;
  IF v_sub.id IS NULL OR v_sub.medicine_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT name, requires_consultation, requires_followup
    INTO v_med
    FROM public.medicines
    WHERE id = v_sub.medicine_id;
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  IF EXISTS (SELECT 1 FROM public.medication_requests WHERE subscription_id = v_sub.id) THEN
    v_kind := 'followup';
    v_needs := coalesce(v_med.requires_followup, false);
  ELSE
    v_kind := 'initial';
    v_needs := coalesce(v_med.requires_consultation, false);
  END IF;
  v_status := CASE WHEN v_needs THEN 'pending_review' ELSE 'approved' END;

  v_await_intake := false;
  IF v_kind = 'initial' AND v_needs AND v_sub.session_id IS NULL THEN
    IF EXISTS (
      SELECT 1
      FROM public.shop_checkout_orders sco
      WHERE sco.stripe_subscription_id = NEW.stripe_subscription_id
    ) THEN
      v_await_intake := true;
    ELSIF v_sub.checkout_group_id IS NOT NULL THEN
      IF EXISTS (
        SELECT 1
        FROM public.subscriptions p
        JOIN public.shop_checkout_orders sco
          ON sco.stripe_subscription_id = p.stripe_subscription_id
        WHERE p.id = v_sub.checkout_group_id
          AND p.session_id IS NULL
      ) THEN
        v_await_intake := true;
      END IF;
    END IF;
  END IF;

  IF v_sub.user_id IS NOT NULL THEN
    SELECT state_code INTO v_state FROM public.profiles WHERE id = v_sub.user_id;
  END IF;
  IF v_state IS NULL AND v_sub.session_id IS NOT NULL THEN
    SELECT state_code INTO v_state FROM public.intake_sessions WHERE id = v_sub.session_id;
  END IF;

  IF v_state IS NOT NULL THEN
    SELECT pr.id INTO v_state_provider
      FROM public.providers pr
      WHERE pr.is_active
        AND upper(v_state) = ANY (SELECT upper(x) FROM unnest(pr.license_states) x)
      LIMIT 1;
  END IF;

  SELECT id INTO v_default_provider FROM public.providers WHERE is_default AND is_active LIMIT 1;

  IF NOT v_needs THEN
    v_provider := v_default_provider;
  ELSIF v_state_provider IS NOT NULL THEN
    v_provider := NULL;
  ELSE
    v_provider := v_default_provider;
  END IF;

  IF v_await_intake THEN
    v_status := 'payment_completed';
    v_provider := NULL;
  END IF;

  v_checkin := NULL;
  v_continue := NULL;
  v_summary := NULL;
  IF v_sub.user_id IS NOT NULL THEN
    SELECT c.id, c.continue_treatment, c.summary
      INTO v_checkin, v_continue, v_summary
      FROM public.renewal_checkins c
      WHERE c.user_id = v_sub.user_id
        AND c.medicine_id = v_sub.medicine_id
        AND c.consumed_at IS NULL
      ORDER BY c.submitted_at DESC
      LIMIT 1;
  END IF;

  IF NOT v_await_intake THEN
    IF v_checkin IS NOT NULL AND coalesce(v_continue, false) IS NOT TRUE THEN
      v_status := 'pending_review';
      v_provider := NULL;
    ELSIF v_kind = 'followup' AND v_checkin IS NULL THEN
      v_status := 'awaiting_renewal_checkin';
      v_provider := NULL;
    END IF;
  END IF;

  IF v_sub.package_id IS NOT NULL THEN
    SELECT variant_id INTO v_variant FROM public.packages WHERE id = v_sub.package_id;
  END IF;

  INSERT INTO public.medication_requests
    (user_id, session_id, subscription_id, payment_id, stripe_invoice_id,
     medicine_id, variant_id, package_id, provider_id, kind, status, requires_consultation,
     renewal_checkin_id)
  VALUES
    (v_sub.user_id, v_sub.session_id, v_sub.id, NEW.id, NEW.stripe_invoice_id,
     v_sub.medicine_id, v_variant, v_sub.package_id, v_provider, v_kind, v_status, v_needs,
     v_checkin)
  ON CONFLICT (stripe_invoice_id) WHERE stripe_invoice_id IS NOT NULL DO NOTHING
  RETURNING id INTO v_req_id;

  IF v_req_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF v_checkin IS NOT NULL THEN
    UPDATE public.renewal_checkins
      SET consumed_at = now()
      WHERE id = v_checkin
        AND consumed_at IS NULL;
    INSERT INTO public.medication_request_events (request_id, status, actor_role, note)
      VALUES (v_req_id, 'renewal_checkin', 'system', v_summary);
  END IF;

  INSERT INTO public.medication_request_events (request_id, status, actor_role)
    VALUES (v_req_id, 'payment_completed', 'system');
  IF v_provider IS NOT NULL THEN
    INSERT INTO public.medication_request_events (request_id, status, actor_role)
      VALUES (v_req_id, 'provider_assigned', 'system');
  END IF;
  IF v_status IS DISTINCT FROM 'payment_completed' THEN
    INSERT INTO public.medication_request_events (request_id, status, actor_role)
      VALUES (v_req_id, v_status, 'system');
  END IF;

  IF v_status = 'approved' THEN
    INSERT INTO public.prescriptions
      (request_id, user_id, provider_id, medicine_id, variant_id, package_id, medicine_name, status)
    VALUES
      (v_req_id, v_sub.user_id, v_provider, v_sub.medicine_id, v_variant, v_sub.package_id, v_med.name, 'generated');
    UPDATE public.medication_requests SET status = 'prescribed', updated_at = now() WHERE id = v_req_id;
    INSERT INTO public.medication_request_events (request_id, status, actor_role)
      VALUES (v_req_id, 'prescribed', 'system');
  END IF;

  RETURN NEW;
EXCEPTION WHEN others THEN
  RAISE WARNING 'create_medication_order_on_payment failed: %', sqlerrm;
  RETURN NEW;
END;
$$;
