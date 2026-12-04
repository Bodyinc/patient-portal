import "server-only";

import type Stripe from "stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { fulfillAdditionalPayment } from "@/lib/orders/additional-payment";
import { provisionAddonSubscriptions } from "@/lib/checkout/provision-addons";
import { recordPayment } from "./record-payment";
import { stripe } from "./server";
import { sendTransactionalEmail } from "@/lib/email/send";
import { refundNotificationEmail } from "@/lib/email/payment-emails";
import {
  cancellationScheduledEmail,
  paymentFailedAdminEmail,
  paymentFailedEmail,
  subscriptionEndedEmail,
} from "@/lib/email/lifecycle-emails";
import { markEmailSent, wasEmailSent } from "@/lib/email/idempotency";
import {
  adminAppUrl,
  adminNotifyEmail,
  appUrl,
  patientEmailByStripeCustomer,
  patientEmailByUserId,
} from "@/lib/email/recipients";
import { subscriptionWillCancel } from "@/lib/billing/subscription-cancel";
import { maybeConvertReferral } from "@/lib/referrals";
import { incrementPromoRedemption } from "@/lib/stripe/promos";
import { recordInvoiceWalletDebit } from "@/lib/wallet";
import type { Json } from "@/lib/supabase/types";

type SubRowSnapshot = {
  id: string;
  user_id: string | null;
  medicine_id: string | null;
  cancel_at_period_end: boolean | null;
  status: string | null;
};

// Field locations vary across Stripe API versions; read defensively.
function periodEndIso(sub: Stripe.Subscription): string | null {
  const anySub = sub as unknown as {
    current_period_end?: number;
    items?: { data?: Array<{ current_period_end?: number }> };
  };
  const ts = anySub.current_period_end ?? anySub.items?.data?.[0]?.current_period_end;
  return ts ? new Date(ts * 1000).toISOString() : null;
}

function invoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  const anyInv = invoice as unknown as {
    subscription?: string | { id?: string };
    parent?: { subscription_details?: { subscription?: string | { id?: string } } };
    lines?: { data?: Array<{ subscription?: string | { id?: string } }> };
  };
  const direct = anyInv.subscription;
  if (typeof direct === "string") return direct;
  if (direct?.id) return direct.id;
  const parent = anyInv.parent?.subscription_details?.subscription;
  if (typeof parent === "string") return parent;
  if (parent?.id) return parent.id;
  const line = anyInv.lines?.data?.find((l) => l.subscription);
  const ls = line?.subscription;
  if (typeof ls === "string") return ls;
  if (ls?.id) return ls.id;
  return null;
}

function invoicePaymentIntentId(invoice: Stripe.Invoice): string | null {
  const pi = (invoice as unknown as { payment_intent?: string | { id?: string } }).payment_intent;
  if (typeof pi === "string") return pi;
  return pi?.id ?? null;
}

function invoiceIntakeSessionId(invoice: Stripe.Invoice): string | null {
  const anyInv = invoice as unknown as {
    parent?: { subscription_details?: { metadata?: Record<string, string> | null } };
    subscription_details?: { metadata?: Record<string, string> | null };
  };
  const meta =
    anyInv.parent?.subscription_details?.metadata ?? anyInv.subscription_details?.metadata ?? null;
  const id = meta?.intake_session_id?.trim();
  return id || null;
}

function customerId(source: { customer?: string | { id?: string } | null }): string | null {
  const c = source.customer;
  if (typeof c === "string") return c;
  return c?.id ?? null;
}

async function medicineNameById(medicineId: string | null | undefined): Promise<string | null> {
  if (!medicineId) return null;
  const { data } = await supabaseAdmin
    .from("medicines")
    .select("name")
    .eq("id", medicineId)
    .maybeSingle();
  return data?.name ?? null;
}

async function notifyCancellationScheduled(
  sub: Stripe.Subscription,
  existing: SubRowSnapshot | null,
): Promise<void> {
  if (!sub.cancel_at_period_end) return;
  if (existing?.cancel_at_period_end) return;

  const key = `cancellation_scheduled`;
  if (await wasEmailSent(key, sub.id)) return;

  const userId = existing?.user_id ?? sub.metadata?.user_id ?? null;
  const patient =
    (await patientEmailByUserId(userId)) ??
    (await patientEmailByStripeCustomer(customerId(sub)).then((email) =>
      email ? { email, fullName: null as string | null } : null,
    ));
  if (!patient) return;

  const medicineName = await medicineNameById(
    existing?.medicine_id ?? sub.metadata?.medicine_id ?? null,
  );
  const { subject, html } = cancellationScheduledEmail({
    fullName: patient.fullName,
    medicineName,
    periodEnd: periodEndIso(sub),
    billingUrl: `${appUrl()}/billing`,
  });
  if (await sendTransactionalEmail({ to: patient.email, subject, html })) {
    await markEmailSent(key, sub.id);
  }
}

async function notifySubscriptionEnded(
  sub: Stripe.Subscription,
  existing: SubRowSnapshot | null,
): Promise<void> {
  const ended = sub.status === "canceled" || Boolean(sub.ended_at);
  if (!ended) return;
  if (existing?.status === "canceled") return;

  const key = "subscription_ended";
  if (await wasEmailSent(key, sub.id)) return;

  const userId = existing?.user_id ?? sub.metadata?.user_id ?? null;
  const patient =
    (await patientEmailByUserId(userId)) ??
    (await patientEmailByStripeCustomer(customerId(sub)).then((email) =>
      email ? { email, fullName: null as string | null } : null,
    ));
  if (!patient) return;

  const medicineName = await medicineNameById(
    existing?.medicine_id ?? sub.metadata?.medicine_id ?? null,
  );
  const { subject, html } = subscriptionEndedEmail({
    fullName: patient.fullName,
    medicineName,
    shopUrl: `${appUrl()}/shop`,
  });
  if (await sendTransactionalEmail({ to: patient.email, subject, html })) {
    await markEmailSent(key, sub.id);
  }
}

async function upsertSubscription(sub: Stripe.Subscription): Promise<void> {
  const meta = sub.metadata ?? {};
  // The trial subscription was replaced by an active one with the same renewal date.
  // Ignore the canceled copy so the patient is not told the medicine ended.
  if (meta.superseded === "1") return;

  const priceId = sub.items?.data?.[0]?.price?.id ?? null;
  const volatile = {
    stripe_customer_id: customerId(sub),
    stripe_price_id: priceId,
    status: sub.status,
    current_period_end: periodEndIso(sub),
    cancel_at_period_end: subscriptionWillCancel(sub),
  };

  const replaces = meta.replaces?.trim();
  if (replaces && sub.status !== "canceled") {
    const { data: moved } = await supabaseAdmin
      .from("subscriptions")
      .update({ ...volatile, stripe_subscription_id: sub.id })
      .eq("stripe_subscription_id", replaces)
      .select("id");
    if (moved?.length) return;
  }

  const { data: existing } = await supabaseAdmin
    .from("subscriptions")
    .select("id, user_id, medicine_id, cancel_at_period_end, status")
    .eq("stripe_subscription_id", sub.id)
    .maybeSingle();

  // Only the volatile fields are updated on existing rows, so the user_id/session_id set
  // at checkout (guest subs carry no user_id in metadata) are never clobbered back to null.
  const { data: updated } = await supabaseAdmin
    .from("subscriptions")
    .update(volatile)
    .eq("stripe_subscription_id", sub.id)
    .select("id");

  if (!updated || updated.length === 0) {
    await supabaseAdmin.from("subscriptions").insert({
      stripe_subscription_id: sub.id,
      ...volatile,
      user_id: meta.user_id || null,
      session_id: meta.intake_session_id || null,
      package_id: meta.package_id || null,
      medicine_id: meta.medicine_id || null,
    });
  }

  await notifyCancellationScheduled(sub, existing ?? null).catch((error) => {
    console.error("[email] cancellation scheduled notify failed:", error);
  });
  await notifySubscriptionEnded(sub, existing ?? null).catch((error) => {
    console.error("[email] subscription ended notify failed:", error);
  });
}

async function customerEmailById(custId: string | null): Promise<string | null> {
  if (!custId) return null;
  try {
    const customer = await stripe.customers.retrieve(custId);
    if (!customer.deleted && customer.email) return customer.email;
  } catch {
    // Customer lookup is best-effort; the caller falls back to no email.
  }
  return null;
}

async function redeemPromoFromSubscription(subscriptionId: string): Promise<void> {
  try {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    const promoId = subscription.metadata?.promo_id?.trim();
    if (!promoId) return;
    // Clear before increment so a duplicate invoice.paid / payment_succeeded pair is a no-op.
    await stripe.subscriptions.update(subscriptionId, {
      metadata: { ...subscription.metadata, promo_id: "", promo_redeemed: "1" },
    });
    await incrementPromoRedemption(promoId);
  } catch (error) {
    console.error("[promos] redeem on invoice.paid failed:", error);
  }
}

async function handleInvoicePaid(
  invoice: Stripe.Invoice,
  options?: { notifyCustomer?: boolean },
): Promise<void> {
  const subId = invoiceSubscriptionId(invoice);
  if (!subId) return;

  const { data: subRow } = await supabaseAdmin
    .from("subscriptions")
    .select("id, user_id, session_id, package_id, medicine_id")
    .eq("stripe_subscription_id", subId)
    .maybeSingle();

  const piId = invoicePaymentIntentId(invoice);

  await recordPayment(
    {
      user_id: subRow?.user_id ?? null,
      session_id: subRow?.session_id ?? invoiceIntakeSessionId(invoice),
      plan_id: subRow?.package_id ?? null,
      stripe_subscription_id: subId,
      stripe_invoice_id: invoice.id,
      stripe_payment_intent_id: piId,
      stripe_customer_id: customerId(invoice),
      amount_cents: invoice.amount_paid ?? invoice.amount_due ?? 0,
      currency: invoice.currency ?? "usd",
      status: "succeeded",
      raw_event: invoice as unknown as Json,
    },
    { sendPatientMail: Boolean(options?.notifyCustomer) },
  );

  // First invoice only — renewals must not re-consume the onboarding promo.
  // Run on invoice.paid (notifyCustomer) so invoice.payment_succeeded doesn't double-count.
  if (options?.notifyCustomer && invoice.billing_reason === "subscription_create") {
    await redeemPromoFromSubscription(subId);
  }

  if ((invoice.amount_paid ?? 0) > 0 || invoice.status === "paid") {
    await supabaseAdmin
      .from("subscriptions")
      .update({ status: "active" })
      .eq("stripe_subscription_id", subId);
  }

  if (subRow?.user_id) {
    try {
      await maybeConvertReferral(subRow.user_id);
    } catch (error) {
      console.error("[referrals] convert on invoice.paid failed:", error);
    }
    await recordInvoiceWalletDebit(invoice, subRow.user_id);
  }

  const { data: order } = await supabaseAdmin
    .from("shop_checkout_orders")
    .update({
      status: "paid",
      stripe_invoice_id: invoice.id,
      stripe_payment_intent_id: piId,
    })
    .eq("stripe_subscription_id", subId)
    .select("id")
    .maybeSingle();

  if (order?.id) {
    await supabaseAdmin.from("shop_checkout_events").insert({
      order_id: order.id,
      event_type: "payment_succeeded",
      payload: { stripe_subscription_id: subId, stripe_invoice_id: invoice.id },
    });
  }

  const sessionId = subRow?.session_id ?? invoiceIntakeSessionId(invoice);
  if (sessionId) {
    if (subRow && !subRow.session_id) {
      await supabaseAdmin
        .from("subscriptions")
        .update({ session_id: sessionId })
        .eq("id", subRow.id);
    }
    // The order is created by the payment trigger, which only copies a session
    // already stored on the subscription. If the signup form is linked a moment
    // later, write it onto the order too. Assignment still waits for the JotForm.
    if (subRow?.id) {
      await supabaseAdmin
        .from("medication_requests")
        .update({ session_id: sessionId, updated_at: new Date().toISOString() })
        .eq("subscription_id", subRow.id)
        .is("session_id", null);
    }
    await supabaseAdmin
      .from("intake_sessions")
      .update({ status: "completed" })
      .eq("id", sessionId)
      .in("status", ["in_progress", "payment_pending"]);
  }

  // Order creation is handled by the DB trigger trg_create_medication_order on payments insert
  // (see migration 20260725110000 / 20260725120000), so it is not duplicated here.

  if (options?.notifyCustomer && invoice.billing_reason === "subscription_create") {
    await provisionAddonSubscriptions({
      stripeSubscriptionId: subId,
      stripeInvoiceId: invoice.id,
    });
  }
}

async function notifyPaymentFailed(invoice: Stripe.Invoice, userId: string | null): Promise<void> {
  const amountCents = invoice.amount_due ?? 0;
  if (amountCents <= 0) return;

  const description =
    invoice.lines?.data?.map((l) => l.description).find(Boolean) ?? "Body Inc subscription";

  const patient =
    (await patientEmailByUserId(userId)) ??
    (invoice.customer_email
      ? { email: invoice.customer_email, fullName: null as string | null }
      : null) ??
    (await patientEmailByStripeCustomer(customerId(invoice)).then((email) =>
      email ? { email, fullName: null as string | null } : null,
    ));

  if (patient) {
    const { subject, html } = paymentFailedEmail({
      fullName: patient.fullName,
      amountCents,
      currency: invoice.currency ?? "usd",
      description,
      billingUrl: `${appUrl()}/billing`,
    });
    await sendTransactionalEmail({ to: patient.email, subject, html });
  }

  const adminTo = adminNotifyEmail();
  if (adminTo) {
    const { subject, html } = paymentFailedAdminEmail({
      patientEmail: patient?.email ?? invoice.customer_email ?? null,
      amountCents,
      currency: invoice.currency ?? "usd",
      stripeInvoiceId: invoice.id,
      adminUrl: adminAppUrl(),
    });
    await sendTransactionalEmail({ to: adminTo, subject, html });
  }
}

async function handleInvoiceFailed(invoice: Stripe.Invoice): Promise<void> {
  const subId = invoiceSubscriptionId(invoice);
  const piId = invoicePaymentIntentId(invoice);

  let userId: string | null = null;
  if (invoice.id) {
    const { data: subRow } = subId
      ? await supabaseAdmin
          .from("subscriptions")
          .select("user_id, session_id, package_id")
          .eq("stripe_subscription_id", subId)
          .maybeSingle()
      : { data: null };

    userId = subRow?.user_id ?? null;

    await recordPayment({
      user_id: userId,
      session_id: subRow?.session_id ?? null,
      plan_id: subRow?.package_id ?? null,
      stripe_subscription_id: subId,
      stripe_invoice_id: invoice.id,
      stripe_payment_intent_id: piId,
      stripe_customer_id: customerId(invoice),
      amount_cents: invoice.amount_due ?? 0,
      currency: invoice.currency ?? "usd",
      status: "failed",
      raw_event: invoice as unknown as Json,
    });
  }

  if (subId) {
    await supabaseAdmin
      .from("subscriptions")
      .update({ status: "past_due" })
      .eq("stripe_subscription_id", subId);
  }

  await notifyPaymentFailed(invoice, userId).catch((error) => {
    console.error("[email] payment failed notify failed:", error);
  });
}

function chargePaymentIntentId(charge: Stripe.Charge): string | null {
  const pi = (charge as unknown as { payment_intent?: string | { id?: string } }).payment_intent;
  if (typeof pi === "string") return pi;
  return pi?.id ?? null;
}

// Reconciles refunds regardless of origin: an admin approval (which calls
// stripe.refunds.create) and a refund issued straight from the Stripe dashboard
// both land here. Marks the payment refunded and closes any open request.
async function sendRefundNotification(charge: Stripe.Charge): Promise<void> {
  const to =
    charge.receipt_email ??
    charge.billing_details?.email ??
    (await customerEmailById(customerId(charge)));
  if (!to) return;

  // charge.refunds is not always present on newer API versions; fall back to the
  // cumulative amount_refunded.
  const latestRefundCents =
    (charge as unknown as { refunds?: { data?: Array<{ amount?: number }> } }).refunds?.data?.[0]
      ?.amount ??
    charge.amount_refunded ??
    0;
  if (latestRefundCents <= 0) return;

  const { subject, html } = refundNotificationEmail({
    amountCents: latestRefundCents,
    currency: charge.currency ?? "usd",
    cardLast4: charge.payment_method_details?.card?.last4 ?? null,
  });
  await sendTransactionalEmail({ to, subject, html });
}

async function handleChargeRefunded(charge: Stripe.Charge): Promise<void> {
  await sendRefundNotification(charge);

  const piId = chargePaymentIntentId(charge);
  const chargeInvoice = (charge as unknown as { invoice?: string | { id?: string } | null })
    .invoice;
  const invoiceId = typeof chargeInvoice === "string" ? chargeInvoice : (chargeInvoice?.id ?? null);

  // Match by payment_intent first; fall back to the invoice id so a refund issued from the
  // Stripe dashboard reconciles even when the payment row never captured a payment_intent.
  let payment: {
    id: string;
    user_id: string | null;
    stripe_subscription_id: string | null;
  } | null = null;
  if (piId) {
    const { data } = await supabaseAdmin
      .from("payments")
      .select("id, user_id, stripe_subscription_id")
      .eq("stripe_payment_intent_id", piId)
      .maybeSingle();
    payment = data ?? null;
  }
  if (!payment && invoiceId) {
    const { data } = await supabaseAdmin
      .from("payments")
      .select("id, user_id, stripe_subscription_id")
      .eq("stripe_invoice_id", invoiceId)
      .maybeSingle();
    payment = data ?? null;
  }
  if (!payment?.id) return;

  await supabaseAdmin.from("payments").update({ status: "refunded" }).eq("id", payment.id);

  const refundId =
    (charge as unknown as { refunds?: { data?: Array<{ id?: string }> } }).refunds?.data?.[0]?.id ??
    null;
  const latestRefundCents =
    (charge as unknown as { refunds?: { data?: Array<{ amount?: number }> } }).refunds?.data?.[0]
      ?.amount ??
    charge.amount_refunded ??
    0;

  const { data: pending } = await supabaseAdmin
    .from("refund_requests")
    .select("id")
    .eq("payment_id", payment.id)
    .eq("status", "pending")
    .maybeSingle();

  if (pending) {
    await supabaseAdmin
      .from("refund_requests")
      .update({
        status: "approved",
        stripe_refund_id: refundId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", pending.id);
    return;
  }

  // Reject-and-refund already writes stripe_refund_id on the request; don't duplicate history.
  const { data: alreadyOnRequest } = await supabaseAdmin
    .from("medication_requests")
    .select("id")
    .eq("payment_id", payment.id)
    .not("stripe_refund_id", "is", null)
    .maybeSingle();
  if (alreadyOnRequest) return;

  const { data: alreadyLogged } = await supabaseAdmin
    .from("refund_requests")
    .select("id")
    .eq("payment_id", payment.id)
    .eq("status", "approved")
    .maybeSingle();
  if (alreadyLogged) return;

  let subscriptionId: string | null = null;
  if (payment.stripe_subscription_id) {
    const { data: sub } = await supabaseAdmin
      .from("subscriptions")
      .select("id")
      .eq("stripe_subscription_id", payment.stripe_subscription_id)
      .maybeSingle();
    subscriptionId = sub?.id ?? null;
  }

  await supabaseAdmin.from("refund_requests").insert({
    user_id: payment.user_id,
    payment_id: payment.id,
    subscription_id: subscriptionId,
    amount_cents: latestRefundCents,
    reason: "Refund processed in Stripe",
    status: "approved",
    stripe_refund_id: refundId,
    reviewed_at: new Date().toISOString(),
  });
}

export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await upsertSubscription(event.data.object as Stripe.Subscription);
      break;
    // Both events fire for the same paid invoice. Payment + order confirmation is one
    // email from settleOrder (claim-before-send). invoice.paid still uniquely redeems promos.
    case "invoice.paid":
      await handleInvoicePaid(event.data.object as Stripe.Invoice, { notifyCustomer: true });
      break;
    case "invoice.payment_succeeded":
      await handleInvoicePaid(event.data.object as Stripe.Invoice);
      break;
    case "invoice.payment_failed":
      await handleInvoiceFailed(event.data.object as Stripe.Invoice);
      break;
    case "charge.refunded":
      await handleChargeRefunded(event.data.object as Stripe.Charge);
      break;
    case "payment_intent.succeeded":
      await fulfillAdditionalPayment(event.data.object as Stripe.PaymentIntent);
      break;
    default:
      break;
  }
}
