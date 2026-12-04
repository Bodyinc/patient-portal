import "server-only";

import { ensureCheckoutAddons } from "@/lib/checkout/provision-addons";
import { sendOrderConfirmationEmail } from "@/lib/email/order-confirmation";
import { resolveMedicineImageSrc } from "@/lib/intake/medicine-image";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sharedCheckoutTracking } from "@/lib/orders/shared-tracking";
import { fetchPatientOrders } from "@/lib/orders/service-data";
import { healAndFetchPendingAdditionalPayments } from "@/lib/orders/additional-payment";
import { fetchPendingMedicineConsents } from "@/lib/orders/medicine-change";
import { maybeReconcileIncompleteSubscription } from "@/lib/stripe/reconcile";
import { canRequestManualRefill } from "@/lib/orders/refill-eligibility";
import { applyRenewalCheckinDue } from "@/lib/orders/renewal-checkin";
import { isConsultationApproved } from "@/lib/orders/status";
import { maybeSyncSubscriptionPeriodEnds } from "@/lib/stripe/sync-period-end";
import type { Json } from "@/lib/supabase/types";
import type {
  MyMedsCurrentMedicationDto,
  MyMedsMedicationRequestDto,
  MyMedsMedicationRequestsListDto,
  MyMedsPageDataDto,
  MyMedsPastMedicationDto,
} from "./types";

const ACTIVE_SUBSCRIPTION_STATUSES = ["active", "trialing", "past_due"];

const SUBSCRIPTION_SELECT =
  "id, medicine_id, package_id, status, is_checkout_primary, checkout_group_id, current_period_end, cancel_at_period_end, created_at, updated_at, medicines(id, name, image_url, important_info), packages(id, name, duration_months, variant_id, medicine_variants(id, name))";

type EmbeddedMedicine = {
  name: string;
  image_url: string | null;
  important_info: Json | null;
} | null;

type EmbeddedPackage = {
  id: string;
  name: string;
  duration_months: number;
  variant_id: string | null;
  medicine_variants?: { id: string; name: string } | null;
} | null;

type SubscriptionRow = {
  id: string;
  medicine_id: string | null;
  package_id: string | null;
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  is_checkout_primary?: boolean | null;
  checkout_group_id?: string | null;
  created_at: string;
  updated_at: string;
  medicines?: EmbeddedMedicine;
  packages?: EmbeddedPackage;
};

function formatQuantitySupply(durationMonths: number | null | undefined): string {
  if (!durationMonths || durationMonths <= 0) return "30 Days";
  if (durationMonths === 1) return "30 Days";
  const tabletEstimate = durationMonths * 30;
  return `${tabletEstimate} Tablets / ${durationMonths} Month${durationMonths === 1 ? "" : "s"}`;
}

function parseDosage(importantInfo: Json | null): string {
  if (!importantInfo) return "—";

  if (typeof importantInfo === "object" && !Array.isArray(importantInfo)) {
    const record = importantInfo as Record<string, unknown>;
    const dosage =
      record.dosage ?? record.dose ?? record.strength ?? record.amount ?? record.dosage_strength;
    if (typeof dosage === "string" && dosage.trim()) return dosage;
  }

  if (Array.isArray(importantInfo)) {
    for (const item of importantInfo) {
      if (typeof item === "string") {
        const match = item.match(/\d+(\.\d+)?\s*mg/i);
        if (match) return match[0];
      }
      if (item && typeof item === "object" && !Array.isArray(item)) {
        const record = item as Record<string, unknown>;
        const label = record.label ?? record.title;
        const value = record.value ?? record.text;
        if (
          typeof label === "string" &&
          /dosage|dose|strength/i.test(label) &&
          typeof value === "string"
        ) {
          return value;
        }
      }
    }
  }

  return "—";
}

function matchesRequestQuery(request: MyMedsMedicationRequestDto, query: string): boolean {
  const haystack = [
    request.orderNumber,
    request.medicationName,
    request.planName ?? "",
    request.statusLabel,
    request.trackingNumber ?? "",
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query.toLowerCase());
}

function statusLabelForPast(status: string): string {
  if (status === "canceled" || status === "cancelled") return "Canceled";
  if (status === "unpaid") return "Ended";
  return "Ended";
}

/** Checkout that never started. A provider medicine change can leave these behind. */
const NEVER_STARTED_SUBSCRIPTION_STATUSES = new Set(["incomplete", "incomplete_expired"]);

type TreatmentOverride = {
  medicineId: string;
  packageId: string | null;
  variantId: string | null;
  medicationName: string;
  currentPlan: string;
  variantName: string | null;
  dosage: string;
  imageSrc: string;
};

type LatestOrderSnapshot = {
  status: string;
  trackingNumber: string | null;
  requiresConsultation: boolean;
  treatment: TreatmentOverride | null;
};

function mapActiveMedication(
  subscription: SubscriptionRow,
  order: LatestOrderSnapshot | null,
): MyMedsCurrentMedicationDto {
  const medicine = subscription.medicines ?? null;
  const pkg = subscription.packages ?? null;
  const subscriptionVariantId = pkg?.medicine_variants?.id ?? pkg?.variant_id ?? null;
  const treatment = order?.treatment;
  const showChangedTreatment = Boolean(
    treatment &&
    (treatment.medicineId !== subscription.medicine_id ||
      (treatment.packageId && treatment.packageId !== subscription.package_id) ||
      (treatment.variantId && treatment.variantId !== subscriptionVariantId)),
  );

  return {
    subscriptionId: subscription.id,
    checkoutGroupId: subscription.checkout_group_id ?? null,
    medicineId: showChangedTreatment ? treatment!.medicineId : subscription.medicine_id,
    packageId: showChangedTreatment
      ? (treatment!.packageId ?? subscription.package_id ?? pkg?.id ?? null)
      : (subscription.package_id ?? pkg?.id ?? null),
    variantId: showChangedTreatment
      ? (treatment!.variantId ?? subscriptionVariantId)
      : subscriptionVariantId,
    medicationName: showChangedTreatment
      ? treatment!.medicationName
      : (medicine?.name ?? "Active Medication"),
    currentPlan: showChangedTreatment ? treatment!.currentPlan : (pkg?.name ?? "Treatment Plan"),
    quantitySupply: formatQuantitySupply(pkg?.duration_months),
    dosage: showChangedTreatment
      ? treatment!.dosage
      : parseDosage(medicine?.important_info ?? null),
    variantName: showChangedTreatment
      ? treatment!.variantName
      : pkg?.medicine_variants?.name?.trim() || null,
    nextRefillDate: subscription.current_period_end,
    imageSrc: showChangedTreatment
      ? treatment!.imageSrc
      : resolveMedicineImageSrc(medicine?.image_url ?? null),
    canRequestRefill: canRequestManualRefill({
      autoPay: !subscription.cancel_at_period_end,
      orderStatus: order?.status ?? null,
      tenureEndsAt: subscription.current_period_end,
    }),
    renewalCheckinDue: false,
    trackingNumber: order?.trackingNumber?.trim() || null,
    consultationApproved: order
      ? isConsultationApproved(order.status, order.requiresConsultation)
      : false,
  };
}

function mapPastMedication(subscription: SubscriptionRow): MyMedsPastMedicationDto {
  const medicine = subscription.medicines ?? null;
  const pkg = subscription.packages ?? null;

  return {
    subscriptionId: subscription.id,
    medicineId: subscription.medicine_id,
    packageId: subscription.package_id ?? pkg?.id ?? null,
    variantId: pkg?.medicine_variants?.id ?? pkg?.variant_id ?? null,
    medicationName: medicine?.name ?? "Previous Medication",
    currentPlan: pkg?.name ?? "Treatment Plan",
    variantName: pkg?.medicine_variants?.name?.trim() || null,
    dosage: parseDosage(medicine?.important_info ?? null),
    imageSrc: resolveMedicineImageSrc(medicine?.image_url ?? null),
    endedAt: subscription.current_period_end ?? subscription.updated_at,
    statusLabel: statusLabelForPast(subscription.status),
  };
}

function withSharedCheckoutTracking(
  meds: MyMedsCurrentMedicationDto[],
): MyMedsCurrentMedicationDto[] {
  const byGroup = new Map<string, MyMedsCurrentMedicationDto[]>();
  for (const med of meds) {
    if (!med.checkoutGroupId) continue;
    const list = byGroup.get(med.checkoutGroupId) ?? [];
    list.push(med);
    byGroup.set(med.checkoutGroupId, list);
  }

  const sharedByGroup = new Map<string, string>();
  for (const [groupId, list] of byGroup) {
    const shared = sharedCheckoutTracking(list.map((med) => med.trackingNumber));
    if (shared) sharedByGroup.set(groupId, shared);
  }

  return meds.map((med) => {
    const shared = med.checkoutGroupId ? sharedByGroup.get(med.checkoutGroupId) : null;
    if (!shared || med.trackingNumber) return med;
    return { ...med, trackingNumber: shared };
  });
}

function byCheckoutRole(a: SubscriptionRow, b: SubscriptionRow) {
  const rank = (row: SubscriptionRow) => (row.is_checkout_primary === false ? 1 : 0);
  const role = rank(a) - rank(b);
  if (role !== 0) return role;
  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
}

/** Newest active subscriptions — used by Dashboard treatment block. */
export async function fetchActiveMedications(
  userId: string,
  options: { reconcile?: boolean } = {},
): Promise<MyMedsCurrentMedicationDto[]> {
  await ensureCheckoutAddons(userId).catch((err) => {
    console.error("[checkout] addon ensure failed:", err);
  });

  if (options.reconcile !== false) {
    await maybeReconcileIncompleteSubscription(userId);
  }

  const { data: subscriptions, error } = await supabaseAdmin
    .from("subscriptions")
    .select(SUBSCRIPTION_SELECT)
    .eq("user_id", userId)
    .in("status", ACTIVE_SUBSCRIPTION_STATUSES)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  if (!subscriptions?.length) return [];

  const rows = (subscriptions as SubscriptionRow[]).sort(byCheckoutRole);
  const orderStatusBySubscription = await latestOrderStatusBySubscription(
    userId,
    rows.map((row) => row.id),
  );

  const meds = withSharedCheckoutTracking(
    rows.map((row) => mapActiveMedication(row, orderStatusBySubscription.get(row.id) ?? null)),
  );
  return applyRenewalCheckinDue(
    userId,
    meds,
    new Map(rows.map((row) => [row.id, !row.cancel_at_period_end])),
  );
}

async function latestOrderStatusBySubscription(
  userId: string,
  subscriptionIds: string[],
): Promise<Map<string, LatestOrderSnapshot>> {
  const ids = subscriptionIds.filter(Boolean);
  if (!ids.length) return new Map();

  const { data, error } = await supabaseAdmin
    .from("medication_requests")
    .select(
      "subscription_id, status, tracking_number, requires_consultation, created_at, medicine_id, variant_id, package_id",
    )
    .eq("user_id", userId)
    .in("subscription_id", ids)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  const closed = new Set(["rejected", "cancelled"]);
  const latestRows: NonNullable<typeof data> = [];
  const seen = new Set<string>();
  for (const row of data ?? []) {
    if (!row.subscription_id || seen.has(row.subscription_id)) continue;
    seen.add(row.subscription_id);
    latestRows.push(row);
  }

  const openRows = latestRows.filter((row) => !closed.has(row.status) && Boolean(row.medicine_id));
  const medicineIds = [
    ...new Set(openRows.map((row) => row.medicine_id).filter(Boolean)),
  ] as string[];
  const variantIds = [
    ...new Set(openRows.map((row) => row.variant_id).filter(Boolean)),
  ] as string[];
  const packageIds = [
    ...new Set(openRows.map((row) => row.package_id).filter(Boolean)),
  ] as string[];

  const [{ data: medicines }, { data: variants }, { data: packages }] = await Promise.all([
    medicineIds.length
      ? supabaseAdmin
          .from("medicines")
          .select("id, name, image_url, important_info")
          .in("id", medicineIds)
      : Promise.resolve({
          data: [] as {
            id: string;
            name: string;
            image_url: string | null;
            important_info: Json | null;
          }[],
        }),
    variantIds.length
      ? supabaseAdmin.from("medicine_variants").select("id, name").in("id", variantIds)
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
    packageIds.length
      ? supabaseAdmin.from("packages").select("id, name").in("id", packageIds)
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);

  const medicineById = new Map((medicines ?? []).map((row) => [row.id, row]));
  const variantById = new Map((variants ?? []).map((row) => [row.id, row.name]));
  const packageById = new Map((packages ?? []).map((row) => [row.id, row.name]));

  const latest = new Map<string, LatestOrderSnapshot>();
  for (const row of latestRows) {
    if (!row.subscription_id) continue;
    const medicine = row.medicine_id ? medicineById.get(row.medicine_id) : undefined;
    const treatment: TreatmentOverride | null =
      medicine && !closed.has(row.status)
        ? {
            medicineId: medicine.id,
            packageId: row.package_id,
            variantId: row.variant_id,
            medicationName: medicine.name,
            currentPlan: (row.package_id && packageById.get(row.package_id)) || "Treatment Plan",
            variantName: (row.variant_id && variantById.get(row.variant_id)?.trim()) || null,
            dosage: parseDosage(medicine.important_info),
            imageSrc: resolveMedicineImageSrc(medicine.image_url),
          }
        : null;
    latest.set(row.subscription_id, {
      status: row.status,
      trackingNumber: row.tracking_number,
      requiresConsultation: row.requires_consultation,
      treatment,
    });
  }
  return latest;
}

function mapOrderToRequestDto(
  o: Awaited<ReturnType<typeof fetchPatientOrders>>[number],
): MyMedsMedicationRequestDto {
  const lines = o.lines.map((line) => ({
    id: line.id,
    medicationName: line.medicationName,
    planName: line.planName,
    status: line.status,
    statusLabel: line.statusLabel,
    isRejected: line.isRejected,
    trackingNumber: line.trackingNumber,
    consultationApproved: line.consultationApproved,
    pendingPaymentCents: line.pendingPaymentCents,
    prescription: line.prescription
      ? {
          id: line.prescription.id,
          medicineName: line.prescription.medicineName,
          directions: line.prescription.directions,
          documentUrl: line.prescription.documentUrl,
        }
      : null,
    timeline: line.timeline,
  }));

  return {
    id: o.id,
    orderNumber: o.orderNumber,
    medicationName: o.medicineName,
    planName: o.planName,
    status: o.status,
    statusLabel: o.statusLabel,
    isRejected: o.isRejected,
    requestDate: o.createdAt,
    trackingNumber: o.trackingNumber,
    consultationApproved:
      lines.length > 0
        ? lines.some((line) => line.consultationApproved)
        : isConsultationApproved(o.status, o.requiresConsultation),
    pendingPaymentCents: o.pendingPayment?.amountCents ?? null,
    payRequestId: o.payRequestId,
    prescription: o.prescription
      ? {
          id: o.prescription.id,
          medicineName: o.prescription.medicineName,
          directions: o.prescription.directions,
          documentUrl: o.prescription.documentUrl,
        }
      : null,
    timeline: o.timeline,
    lines,
  };
}

export async function fetchMedicationRequests(
  userId: string,
  options: { page?: number; pageSize?: number; query?: string } = {},
): Promise<MyMedsMedicationRequestsListDto> {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.max(1, Math.min(50, options.pageSize ?? 10));
  const query = (options.query ?? "").trim();
  const start = (page - 1) * pageSize;

  // Group a checkout into one order before paging, so a page boundary cannot split it.
  const orders = await fetchPatientOrders(userId);
  const filtered = orders
    .map(mapOrderToRequestDto)
    .filter((request) => (query ? matchesRequestQuery(request, query) : true));
  const total = filtered.length;

  return {
    items: filtered.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
    query,
  };
}

export async function fetchMyMedsPageData(
  userId: string,
  options: { page?: number; pageSize?: number; query?: string } = {},
): Promise<MyMedsPageDataDto> {
  await ensureCheckoutAddons(userId).catch((err) => {
    console.error("[checkout] addon ensure failed:", err);
  });
  const { data: primarySub } = await supabaseAdmin
    .from("subscriptions")
    .select("stripe_subscription_id")
    .eq("user_id", userId)
    .eq("is_checkout_primary", true)
    .in("status", ["active", "trialing", "past_due"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (primarySub?.stripe_subscription_id) {
    const { data: checkoutPayment } = await supabaseAdmin
      .from("payments")
      .select("id")
      .eq("stripe_subscription_id", primarySub.stripe_subscription_id)
      .eq("status", "succeeded")
      .gt("amount_cents", 0)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (checkoutPayment?.id) {
      await sendOrderConfirmationEmail(checkoutPayment.id).catch((err) => {
        console.error("[email] order confirmation on my meds failed:", err);
      });
    }
  }

  const [didReconcile, pendingPayments, pendingConsents, initialSubs, requests] = await Promise.all(
    [
      maybeReconcileIncompleteSubscription(userId),
      healAndFetchPendingAdditionalPayments(userId).catch((err) => {
        console.error("[additional_payments] My Meds load failed:", err);
        return [];
      }),
      fetchPendingMedicineConsents(userId).catch((err) => {
        console.error("[medicine-change] My Meds consent load failed:", err);
        return [];
      }),
      supabaseAdmin
        .from("subscriptions")
        .select(SUBSCRIPTION_SELECT)
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      fetchMedicationRequests(userId, options),
      maybeSyncSubscriptionPeriodEnds(userId).catch((err) => {
        console.error("[subscriptions] my-meds period sync failed:", err);
      }),
    ],
  );

  const subscriptionsResult =
    didReconcile === true
      ? await supabaseAdmin
          .from("subscriptions")
          .select(SUBSCRIPTION_SELECT)
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
      : initialSubs;

  if (subscriptionsResult.error) throw new Error(subscriptionsResult.error.message);

  const rows = ((subscriptionsResult.data ?? []) as SubscriptionRow[]).sort(byCheckoutRole);
  const activeStatusSet = new Set(ACTIVE_SUBSCRIPTION_STATUSES);

  const activeRows = rows.filter((row) => activeStatusSet.has(row.status));
  const orderStatusBySubscription = await latestOrderStatusBySubscription(
    userId,
    activeRows.map((row) => row.id),
  );
  const activeMedications = await applyRenewalCheckinDue(
    userId,
    withSharedCheckoutTracking(
      activeRows.map((row) =>
        mapActiveMedication(row, orderStatusBySubscription.get(row.id) ?? null),
      ),
    ),
    new Map(activeRows.map((row) => [row.id, !row.cancel_at_period_end])),
  );

  const activeMedicineIds = new Set(
    activeMedications.map((med) => med.medicineId).filter((id): id is string => Boolean(id)),
  );
  // The active card already shows the medicine the provider switched to.
  // The subscription row still names the previous medicine; that one is not a past treatment.
  const replacedMedicineIds = new Set<string>();
  for (const row of activeRows) {
    const shown = activeMedications.find((med) => med.subscriptionId === row.id);
    if (shown?.medicineId && row.medicine_id && shown.medicineId !== row.medicine_id) {
      replacedMedicineIds.add(row.medicine_id);
    }
  }

  const seenMedicineIds = new Set<string>([...activeMedicineIds, ...replacedMedicineIds]);
  const pastMedications: MyMedsPastMedicationDto[] = [];
  // Prefer newest ended treatments first (updated_at), independent of created_at order above.
  const pastRows = [...rows]
    .filter((row) => !activeStatusSet.has(row.status))
    .filter((row) => !NEVER_STARTED_SUBSCRIPTION_STATUSES.has(row.status))
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());

  for (const row of pastRows) {
    const medicineId = row.medicine_id;
    if (medicineId && seenMedicineIds.has(medicineId)) continue;
    if (medicineId) seenMedicineIds.add(medicineId);
    pastMedications.push(mapPastMedication(row));
  }

  return { activeMedications, pastMedications, requests, pendingPayments, pendingConsents };
}
