import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";

import {
  currentSnapshot,
  lbsFromKg,
  progressLines,
  snapshotFromMetric,
  type BmiSnapshot,
} from "./bmi-progress";
import { buildRenewalCheckinHref } from "./renewal-checkin-href";
import { buildShopCheckoutHref } from "@/lib/shop/checkout-href";
import { canRequestManualRefill } from "./refill-eligibility";

const ACTIVE_SUBSCRIPTION_STATUSES = ["active", "trialing", "past_due"];
const RENEWAL_LEAD_MS = 7 * 24 * 60 * 60 * 1000;

export const RENEWAL_CHECKIN_REQUIRED_MESSAGE =
  "Complete the renewal check-in before this renewal can be processed.";

export const RENEWAL_CHECKIN_DECLINED_MESSAGE =
  "You told us you do not want to continue this treatment. Your provider will review that before the renewal goes through. You can update your answers if that was a mistake.";

type ActiveSub = {
  id: string;
  medicine_id: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean | null;
  medicines?: { name: string } | { name: string }[] | null;
};

type OpenCheckin = {
  id: string;
  feeling: string;
  side_effects: string;
  medical_changes: string;
  continue_treatment: boolean;
  summary: string;
  period_end: string;
  consumed_at: string | null;
  weight_kg: number | null;
  height_cm: number | null;
  bmi: number | null;
  baseline_weight_kg: number | null;
  baseline_bmi: number | null;
  previous_weight_kg: number | null;
  previous_bmi: number | null;
};

export type RenewalCheckinAnswers = {
  feeling: string;
  sideEffects: string;
  medicalChanges: string;
  continueTreatment: boolean;
  weightLbs: number;
  heightFeet?: number;
  heightInches?: number;
};

export type RenewalBmiContext = {
  heightCm: number | null;
  starting: BmiSnapshot | null;
  previous: BmiSnapshot | null;
  baselineWeightKg: number | null;
  baselineBmi: number | null;
  previousWeightKg: number | null;
  previousBmi: number | null;
};

export type RenewalCheckinPageState =
  | { kind: "missing" }
  | { kind: "checkout"; href: string }
  | { kind: "too_early"; medicineName: string; renewsOn: string }
  | {
      kind: "submitted";
      medicineName: string;
      continueTreatment: boolean;
      autoPay: boolean;
      checkoutHref: string | null;
      progress: string[];
    }
  | {
      kind: "form";
      medicineName: string;
      declined: boolean;
      defaults: RenewalCheckinAnswers | null;
      bmi: RenewalBmiContext;
    };

function asNumber(value: number | string | null | undefined): number | null {
  if (value == null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function snapshotFromStored(
  weightKg: number | null,
  bmi: number | null,
  heightCm: number | null,
): BmiSnapshot | null {
  const weight = asNumber(weightKg);
  if (weight == null || weight <= 0) return null;
  const storedBmi = asNumber(bmi);
  const height = asNumber(heightCm);
  return {
    weightLbs: lbsFromKg(weight),
    bmi: storedBmi ?? (height ? snapshotFromMetric(height, weight).bmi : null),
  };
}

async function loadBmiContext(
  userId: string,
  excludeCheckinId?: string | null,
): Promise<RenewalBmiContext> {
  const [{ data: sessions, error: sessionError }, { data: checkins, error: checkinError }] =
    await Promise.all([
      supabaseAdmin
        .from("intake_sessions")
        .select("height_cm, weight_kg, created_at")
        .eq("claimed_by_user_id", userId)
        .order("created_at", { ascending: true }),
      supabaseAdmin
        .from("renewal_checkins")
        .select("id, weight_kg, height_cm, bmi, submitted_at")
        .eq("user_id", userId)
        .not("weight_kg", "is", null)
        .order("submitted_at", { ascending: false })
        .limit(8),
    ]);
  if (sessionError) throw new Error(sessionError.message);
  if (checkinError) throw new Error(checkinError.message);

  const baseline = (sessions ?? []).find(
    (row) => asNumber(row.height_cm) != null && asNumber(row.weight_kg) != null,
  );
  const prior = (checkins ?? []).find((row) => row.id !== excludeCheckinId);
  const baselineHeight = asNumber(baseline?.height_cm);
  const heightCm = baselineHeight ?? asNumber(prior?.height_cm);
  let starting =
    baselineHeight != null && asNumber(baseline?.weight_kg) != null
      ? snapshotFromMetric(baselineHeight, asNumber(baseline?.weight_kg) as number)
      : null;
  let baselineWeightKg = starting ? asNumber(baseline?.weight_kg) : null;
  let baselineBmi = starting?.bmi ?? null;
  if (!starting) {
    const { data: first, error: firstError } = await supabaseAdmin
      .from("renewal_checkins")
      .select("id, baseline_weight_kg, baseline_bmi, weight_kg, bmi, height_cm")
      .eq("user_id", userId)
      .not("weight_kg", "is", null)
      .order("submitted_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (firstError) throw new Error(firstError.message);
    if (first) {
      starting = snapshotFromStored(
        asNumber(first.baseline_weight_kg) ?? asNumber(first.weight_kg),
        asNumber(first.baseline_bmi) ?? asNumber(first.bmi),
        asNumber(first.height_cm) ?? heightCm,
      );
      baselineWeightKg = asNumber(first.baseline_weight_kg) ?? asNumber(first.weight_kg);
      baselineBmi = asNumber(first.baseline_bmi) ?? starting?.bmi ?? null;
    }
  }
  const previous = snapshotFromStored(
    asNumber(prior?.weight_kg ?? null),
    asNumber(prior?.bmi ?? null),
    asNumber(prior?.height_cm ?? null) ?? heightCm,
  );

  return {
    heightCm,
    starting,
    previous,
    baselineWeightKg,
    baselineBmi,
    previousWeightKg: asNumber(prior?.weight_kg ?? null),
    previousBmi: previous?.bmi ?? null,
  };
}

function measurementFromAnswers(bmi: RenewalBmiContext, answers: RenewalCheckinAnswers) {
  const measured = currentSnapshot({
    heightCm: bmi.heightCm,
    heightFeet: answers.heightFeet,
    heightInches: answers.heightInches,
    weightLbs: answers.weightLbs,
  });
  if (!measured) {
    throw new Error(
      bmi.heightCm ? "Enter your current weight." : "Enter your height and current weight.",
    );
  }
  const lines = progressLines({
    starting: bmi.starting,
    previous: bmi.previous,
    current: measured.snapshot,
  });
  return { measured, lines };
}

function medicineNameOf(sub: ActiveSub): string {
  const med = sub.medicines;
  if (Array.isArray(med)) return med[0]?.name ?? "your treatment";
  return med?.name ?? "your treatment";
}

function sameInstant(left: string | null, right: string | null): boolean {
  if (!left || !right) return false;
  const a = new Date(left).getTime();
  const b = new Date(right).getTime();
  return !Number.isNaN(a) && a === b;
}

function autopayWindowOpen(periodEnd: string | null, now = new Date()): boolean {
  if (!periodEnd) return false;
  const end = new Date(periodEnd).getTime();
  if (Number.isNaN(end)) return false;
  const t = now.getTime();
  return t >= end - RENEWAL_LEAD_MS && t < end;
}

async function loadActiveSubscription(
  userId: string,
  medicineId: string,
  subscriptionId?: string | null,
): Promise<ActiveSub | null> {
  let query = supabaseAdmin
    .from("subscriptions")
    .select("id, medicine_id, current_period_end, cancel_at_period_end, medicines(name)")
    .eq("user_id", userId)
    .in("status", ACTIVE_SUBSCRIPTION_STATUSES);
  query = subscriptionId ? query.eq("id", subscriptionId) : query.eq("medicine_id", medicineId);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as ActiveSub | null) ?? null;
}

async function loadRelevantCheckin(
  subscriptionId: string,
  periodEnd: string | null,
): Promise<OpenCheckin | null> {
  const { data, error } = await supabaseAdmin
    .from("renewal_checkins")
    .select(
      "id, feeling, side_effects, medical_changes, continue_treatment, summary, period_end, consumed_at, weight_kg, height_cm, bmi, baseline_weight_kg, baseline_bmi, previous_weight_kg, previous_bmi",
    )
    .eq("subscription_id", subscriptionId)
    .order("submitted_at", { ascending: false })
    .limit(5);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as OpenCheckin[];
  return (
    rows.find((row) => row.consumed_at == null) ??
    rows.find((row) => sameInstant(row.period_end, periodEnd)) ??
    null
  );
}

async function latestOrderStatus(subscriptionId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin
    .from("medication_requests")
    .select("status")
    .eq("subscription_id", subscriptionId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.status ?? null;
}

function checkoutHrefFor(options: {
  medicineId: string;
  variantId?: string | null;
  packageId?: string | null;
  from?: string | null;
}): string {
  return buildShopCheckoutHref({
    medicineId: options.medicineId,
    variantId: options.variantId,
    packageId: options.packageId,
    from: options.from,
  });
}

export function renewalCheckinSummary(
  answers: RenewalCheckinAnswers,
  progress: string[] = [],
): string {
  const continueLabel = answers.continueTreatment ? "Yes" : "No";
  return [
    "Renewal check-in",
    `Feeling: ${answers.feeling}`,
    `Side effects: ${answers.sideEffects}`,
    `Health changes: ${answers.medicalChanges}`,
    `Continue treatment: ${continueLabel}`,
    ...progress,
  ].join("\n");
}

/** Manual refill checkout cannot start until an open check-in says the patient wants to continue. */
export async function renewalCheckoutGate(
  userId: string,
  medicineId: string,
  links: { variantId?: string | null; packageId?: string | null; from?: string | null },
): Promise<{ action: "form"; href: string } | { action: "declined" } | null> {
  const sub = await loadActiveSubscription(userId, medicineId);
  if (!sub) return null;

  const orderStatus = await latestOrderStatus(sub.id);
  const canRefill = canRequestManualRefill({
    autoPay: !sub.cancel_at_period_end,
    orderStatus,
    tenureEndsAt: sub.current_period_end,
  });
  if (!canRefill) return null;

  const checkin = await loadRelevantCheckin(sub.id, sub.current_period_end);
  if (!checkin) {
    return {
      action: "form",
      href: buildRenewalCheckinHref({ medicineId, ...links }),
    };
  }
  if (!checkin.continue_treatment) return { action: "declined" };
  return null;
}

export async function getRenewalCheckinPage(options: {
  userId: string;
  medicineId: string;
  subscriptionId?: string | null;
  variantId?: string | null;
  packageId?: string | null;
  from?: string | null;
}): Promise<RenewalCheckinPageState> {
  const sub = await loadActiveSubscription(
    options.userId,
    options.medicineId,
    options.subscriptionId,
  );
  const links = {
    medicineId: options.medicineId,
    variantId: options.variantId,
    packageId: options.packageId,
    from: options.from,
  };
  if (!sub?.medicine_id || !sub.current_period_end) {
    return { kind: "checkout", href: checkoutHrefFor(links) };
  }

  const [orderStatus, checkin, held] = await Promise.all([
    latestOrderStatus(sub.id),
    loadRelevantCheckin(sub.id, sub.current_period_end),
    supabaseAdmin
      .from("medication_requests")
      .select("id")
      .eq("subscription_id", sub.id)
      .eq("status", "awaiting_renewal_checkin")
      .limit(1)
      .maybeSingle(),
  ]);
  if (held.error) throw new Error(held.error.message);

  const autoPay = !sub.cancel_at_period_end;
  const canRefill = canRequestManualRefill({
    autoPay,
    orderStatus,
    tenureEndsAt: sub.current_period_end,
  });
  const heldRequest = Boolean(held.data);
  const due =
    !checkin &&
    (canRefill || heldRequest || (autoPay && autopayWindowOpen(sub.current_period_end)));
  const medicineName = medicineNameOf(sub);
  const checkoutHref = canRefill ? checkoutHrefFor(links) : null;
  const bmi = await loadBmiContext(options.userId, checkin?.id);

  const savedWeight = asNumber(checkin?.weight_kg);
  const defaults: RenewalCheckinAnswers | null = checkin
    ? {
        feeling: checkin.feeling,
        sideEffects: checkin.side_effects,
        medicalChanges: checkin.medical_changes,
        continueTreatment: checkin.continue_treatment,
        weightLbs: savedWeight != null ? lbsFromKg(savedWeight) : 0,
      }
    : null;

  if (checkin && checkin.continue_treatment && checkoutHref) {
    return { kind: "checkout", href: checkoutHref };
  }

  if (checkin && !checkin.continue_treatment) {
    return { kind: "form", medicineName, declined: true, defaults, bmi };
  }

  if (checkin) {
    const current = snapshotFromStored(
      asNumber(checkin.weight_kg),
      asNumber(checkin.bmi),
      asNumber(checkin.height_cm) ?? bmi.heightCm,
    );
    return {
      kind: "submitted",
      medicineName,
      continueTreatment: checkin.continue_treatment,
      autoPay,
      checkoutHref,
      progress: current
        ? progressLines({
            starting:
              snapshotFromStored(
                asNumber(checkin.baseline_weight_kg),
                asNumber(checkin.baseline_bmi),
                bmi.heightCm,
              ) ?? bmi.starting,
            previous:
              snapshotFromStored(
                asNumber(checkin.previous_weight_kg),
                asNumber(checkin.previous_bmi),
                bmi.heightCm,
              ) ?? bmi.previous,
            current,
          })
        : [],
    };
  }

  if (!due) {
    return { kind: "too_early", medicineName, renewsOn: sub.current_period_end };
  }

  return { kind: "form", medicineName, declined: false, defaults: null, bmi };
}

export async function saveRenewalCheckin(options: {
  userId: string;
  medicineId: string;
  subscriptionId?: string | null;
  answers: RenewalCheckinAnswers;
}): Promise<{ autoPay: boolean; canRefill: boolean; progress: string[] }> {
  const sub = await loadActiveSubscription(
    options.userId,
    options.medicineId,
    options.subscriptionId,
  );
  if (!sub?.current_period_end) {
    throw new Error("This treatment is not up for renewal.");
  }

  const existing = await loadRelevantCheckin(sub.id, sub.current_period_end);
  const openExisting = existing && existing.consumed_at == null ? existing : null;
  const bmi = await loadBmiContext(options.userId, openExisting?.id);
  const { measured, lines } = measurementFromAnswers(bmi, options.answers);
  const summary = renewalCheckinSummary(options.answers, lines);
  const bmiFields = {
    weight_kg: measured.weightKg,
    height_cm: measured.heightCm,
    bmi: measured.snapshot.bmi,
    baseline_weight_kg: bmi.baselineWeightKg ?? measured.weightKg,
    baseline_bmi: bmi.baselineBmi ?? measured.snapshot.bmi,
    previous_weight_kg: bmi.previousWeightKg,
    previous_bmi: bmi.previousBmi,
  };
  if (openExisting) {
    const { error } = await supabaseAdmin
      .from("renewal_checkins")
      .update({
        feeling: options.answers.feeling,
        side_effects: options.answers.sideEffects,
        medical_changes: options.answers.medicalChanges,
        continue_treatment: options.answers.continueTreatment,
        summary,
        period_end: sub.current_period_end,
        submitted_at: new Date().toISOString(),
        ...bmiFields,
      })
      .eq("id", openExisting.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabaseAdmin.from("renewal_checkins").insert({
      user_id: options.userId,
      subscription_id: sub.id,
      medicine_id: sub.medicine_id,
      period_end: sub.current_period_end,
      feeling: options.answers.feeling,
      side_effects: options.answers.sideEffects,
      medical_changes: options.answers.medicalChanges,
      continue_treatment: options.answers.continueTreatment,
      summary,
      ...bmiFields,
    });
    if (error) throw new Error(error.message);
  }

  await releaseHeldRenewal(options.userId, sub.id, options.answers);

  const orderStatus = await latestOrderStatus(sub.id);
  const autoPay = !sub.cancel_at_period_end;
  return {
    autoPay,
    canRefill: canRequestManualRefill({
      autoPay,
      orderStatus,
      tenureEndsAt: sub.current_period_end,
    }),
    progress: lines,
  };
}

async function releaseHeldRenewal(
  userId: string,
  subscriptionId: string,
  answers: RenewalCheckinAnswers,
): Promise<void> {
  const { data: held, error } = await supabaseAdmin
    .from("medication_requests")
    .select("id")
    .eq("user_id", userId)
    .eq("subscription_id", subscriptionId)
    .eq("status", "awaiting_renewal_checkin");
  if (error) throw new Error(error.message);
  if (!held?.length) return;

  const { data: checkin, error: checkinError } = await supabaseAdmin
    .from("renewal_checkins")
    .select("id, summary")
    .eq("subscription_id", subscriptionId)
    .is("consumed_at", null)
    .maybeSingle();
  if (checkinError) throw new Error(checkinError.message);
  if (!checkin) return;

  const now = new Date().toISOString();
  const ids = held.map((row) => row.id);
  const { error: updateError } = await supabaseAdmin
    .from("medication_requests")
    .update({
      status: "pending_review",
      renewal_checkin_id: checkin.id,
      updated_at: now,
    })
    .in("id", ids)
    .eq("status", "awaiting_renewal_checkin");
  if (updateError) throw new Error(updateError.message);

  const { error: consumeError } = await supabaseAdmin
    .from("renewal_checkins")
    .update({ consumed_at: now })
    .eq("id", checkin.id)
    .is("consumed_at", null);
  if (consumeError) throw new Error(consumeError.message);

  const note = checkin.summary || renewalCheckinSummary(answers);
  const { error: eventError } = await supabaseAdmin.from("medication_request_events").insert(
    ids.flatMap((requestId) => [
      {
        request_id: requestId,
        status: "renewal_checkin",
        actor_role: "patient",
        note,
      },
      {
        request_id: requestId,
        status: "pending_review",
        actor_role: "system",
        note: "Renewal check-in received. A provider needs to review the patient's current condition.",
      },
    ]),
  );
  if (eventError) throw new Error(eventError.message);
}

export async function applyRenewalCheckinDue<
  T extends { subscriptionId: string; canRequestRefill: boolean; nextRefillDate: string | null },
>(
  userId: string,
  meds: T[],
  autoPayBySubscription: Map<string, boolean>,
): Promise<Array<T & { renewalCheckinDue: boolean }>> {
  if (meds.length === 0) return [];
  const ids = meds.map((med) => med.subscriptionId).filter(Boolean);
  const [{ data: checkins, error: checkinError }, { data: held, error: heldError }] =
    await Promise.all([
      supabaseAdmin
        .from("renewal_checkins")
        .select("subscription_id, period_end, consumed_at")
        .eq("user_id", userId)
        .in("subscription_id", ids),
      supabaseAdmin
        .from("medication_requests")
        .select("subscription_id")
        .eq("user_id", userId)
        .eq("status", "awaiting_renewal_checkin")
        .in("subscription_id", ids),
    ]);
  if (checkinError) throw new Error(checkinError.message);
  if (heldError) throw new Error(heldError.message);

  const satisfied = new Set(
    (checkins ?? [])
      .filter((row) => {
        const med = meds.find((item) => item.subscriptionId === row.subscription_id);
        return row.consumed_at == null || sameInstant(row.period_end, med?.nextRefillDate ?? null);
      })
      .map((row) => row.subscription_id),
  );
  const waiting = new Set(
    (held ?? []).map((row) => row.subscription_id).filter((id): id is string => Boolean(id)),
  );

  return meds.map((med) => {
    const due =
      !satisfied.has(med.subscriptionId) &&
      (med.canRequestRefill ||
        waiting.has(med.subscriptionId) ||
        (autoPayBySubscription.get(med.subscriptionId) === true &&
          autopayWindowOpen(med.nextRefillDate)));
    return { ...med, renewalCheckinDue: due };
  });
}
