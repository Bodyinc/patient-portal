"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requirePatientSession } from "@/lib/auth/require-patient";
import { saveRenewalCheckin } from "@/lib/orders/renewal-checkin";
import { buildShopCheckoutHref } from "@/lib/shop/checkout-href";
import { userFacingMessage } from "@/lib/user-message";

const schema = z.object({
  medicineId: z.string().trim().min(1),
  subscriptionId: z.string().trim().optional(),
  variantId: z.string().trim().optional(),
  packageId: z.string().trim().optional(),
  from: z.string().trim().optional(),
  feeling: z
    .string()
    .trim()
    .min(1, "Tell us how you are feeling.")
    .max(2000, "Use 2000 characters or fewer."),
  sideEffects: z
    .string()
    .trim()
    .min(1, "Tell us about any side effects. Write none if you have not had any.")
    .max(2000, "Use 2000 characters or fewer."),
  medicalChanges: z
    .string()
    .trim()
    .min(1, "Tell us about any health changes. Write none if nothing has changed.")
    .max(2000, "Use 2000 characters or fewer."),
  continueTreatment: z.boolean(),
  weightLbs: z.number().positive("Enter your current weight.").max(1500, "Enter a valid weight."),
  heightFeet: z.number().int().min(3).max(8).optional(),
  heightInches: z.number().int().min(0).max(11).optional(),
});

export type RenewalCheckinSubmitResult =
  { ok: true; href: string; message: string; progress: string[] } | { ok: false; message: string };

export async function submitRenewalCheckin(input: {
  medicineId: string;
  subscriptionId?: string;
  variantId?: string;
  packageId?: string;
  from?: string;
  feeling: string;
  sideEffects: string;
  medicalChanges: string;
  continueTreatment: boolean;
  weightLbs: number;
  heightFeet?: number;
  heightInches?: number;
}): Promise<RenewalCheckinSubmitResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check your answers and try again.",
    };
  }

  try {
    const { user } = await requirePatientSession();
    const saved = await saveRenewalCheckin({
      userId: user.id,
      medicineId: parsed.data.medicineId,
      subscriptionId: parsed.data.subscriptionId,
      answers: {
        feeling: parsed.data.feeling,
        sideEffects: parsed.data.sideEffects,
        medicalChanges: parsed.data.medicalChanges,
        continueTreatment: parsed.data.continueTreatment,
        weightLbs: parsed.data.weightLbs,
        heightFeet: parsed.data.heightFeet,
        heightInches: parsed.data.heightInches,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/my-meds");
    revalidatePath("/shop/checkout");

    if (!parsed.data.continueTreatment) {
      return {
        ok: true,
        href: "/billing",
        message:
          "Your provider will review this before the renewal is processed. Nothing else is charged from this form.",
        progress: saved.progress,
      };
    }

    if (saved.canRefill) {
      return {
        ok: true,
        href: buildShopCheckoutHref({
          medicineId: parsed.data.medicineId,
          variantId: parsed.data.variantId,
          packageId: parsed.data.packageId,
          from: parsed.data.from ?? "my-meds",
        }),
        message: "Check-in saved. You can request the refill now.",
        progress: saved.progress,
      };
    }

    return {
      ok: true,
      href: "/dashboard",
      message:
        "Check-in saved. Your provider can review how you are doing, including your weight change, before this renewal is processed.",
      progress: saved.progress,
    };
  } catch (error) {
    return {
      ok: false,
      message: userFacingMessage(error, "We couldn't save your check-in. Please try again."),
    };
  }
}
