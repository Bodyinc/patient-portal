export type MyMedsCurrentMedicationDto = {
  subscriptionId: string;
  checkoutGroupId: string | null;
  medicineId: string | null;
  packageId: string | null;
  variantId: string | null;
  medicationName: string;
  currentPlan: string;
  quantitySupply: string;
  dosage: string;
  variantName: string | null;
  nextRefillDate: string | null;
  imageSrc: string;
  /** Manual refill is open: order delivered, last week of the plan, and not auto-pay. */
  canRequestRefill: boolean;
  /** Short condition form is required before this renewal is processed. */
  renewalCheckinDue: boolean;
  trackingNumber: string | null;
  /** Consultation was required and the provider has approved it. */
  consultationApproved: boolean;
};

export type MyMedsPastMedicationDto = {
  subscriptionId: string;
  medicineId: string | null;
  packageId: string | null;
  variantId: string | null;
  medicationName: string;
  currentPlan: string;
  variantName: string | null;
  dosage: string;
  imageSrc: string;
  endedAt: string | null;
  statusLabel: string;
};

export type MyMedsTimelineStepDto = {
  key: string;
  label: string;
  state: "done" | "current" | "upcoming";
  at: string | null;
};

export type MyMedsOrderLineDto = {
  id: string;
  medicationName: string;
  planName: string | null;
  status: string;
  statusLabel: string;
  isRejected: boolean;
  trackingNumber: string | null;
  consultationApproved: boolean;
  pendingPaymentCents: number | null;
  prescription: {
    id: string;
    medicineName: string;
    directions: string | null;
    documentUrl: string | null;
  } | null;
  timeline: MyMedsTimelineStepDto[];
};

export type MyMedsMedicationRequestDto = {
  id: string;
  orderNumber: string;
  medicationName: string;
  planName: string | null;
  status: string;
  statusLabel: string;
  isRejected: boolean;
  requestDate: string;
  trackingNumber: string | null;
  consultationApproved: boolean;
  pendingPaymentCents: number | null;
  /** Request that owns an extra charge when the checkout was grouped into one order. */
  payRequestId: string | null;
  prescription: {
    id: string;
    medicineName: string;
    directions: string | null;
    documentUrl: string | null;
  } | null;
  timeline: MyMedsTimelineStepDto[];
  /** Present when several medicines purchased together are shown as one order. */
  lines: MyMedsOrderLineDto[];
};

export type MyMedsMedicationRequestsListDto = {
  items: MyMedsMedicationRequestDto[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: string;
};

export type MyMedsPendingConsentDto = {
  requestId: string;
  orderNumber: string;
  medicineName: string;
  creditCents: number;
};

export type MyMedsPendingPaymentDto = {
  requestId: string;
  orderNumber: string;
  medicineName: string;
  amountCents: number;
  reason: string | null;
};

export type MyMedsPageDataDto = {
  activeMedications: MyMedsCurrentMedicationDto[];
  pastMedications: MyMedsPastMedicationDto[];
  requests: MyMedsMedicationRequestsListDto;
  pendingPayments: MyMedsPendingPaymentDto[];
  pendingConsents: MyMedsPendingConsentDto[];
};
