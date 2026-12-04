/** Patient renewal check-in. Checkout stays blocked until this form is on file. */
export function buildRenewalCheckinHref(options: {
  medicineId: string;
  subscriptionId?: string | null;
  variantId?: string | null;
  packageId?: string | null;
  from?: string | null;
}): string {
  const params = new URLSearchParams({ id: options.medicineId });
  if (options.subscriptionId) params.set("subscription", options.subscriptionId);
  if (options.variantId) params.set("variant", options.variantId);
  if (options.packageId) params.set("package", options.packageId);
  if (options.from) params.set("from", options.from);
  return `/renewal/checkin?${params.toString()}`;
}
