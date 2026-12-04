import Link from "next/link";
import { redirect } from "next/navigation";

import { requirePatientSession } from "@/lib/auth/require-patient";
import { formatPortalDate } from "@/lib/date-format";
import { getRenewalCheckinPage } from "@/lib/orders/renewal-checkin";

import RenewalCheckinForm from "./_components/RenewalCheckinForm";

export default async function RenewalCheckinPage({
  searchParams,
}: {
  searchParams?: Promise<{
    id?: string;
    subscription?: string;
    from?: string;
    variant?: string;
    package?: string;
  }>;
}) {
  const { user } = await requirePatientSession();
  const params = (await searchParams) ?? {};
  const medicineId = params.id?.trim() ?? "";

  if (!medicineId) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6">
        <Notice
          title="Renewal check-in"
          body="Choose the treatment you want to renew from My Meds."
          href="/my-meds"
          label="Go to My Meds"
        />
      </main>
    );
  }

  const state = await getRenewalCheckinPage({
    userId: user.id,
    medicineId,
    subscriptionId: params.subscription,
    variantId: params.variant,
    packageId: params.package,
    from: params.from,
  });

  if (state.kind === "checkout") redirect(state.href);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6">
      {state.kind === "too_early" ? (
        <Notice
          title="Renewal check-in"
          body={`Your ${state.medicineName} check-in opens one week before the renewal on ${formatPortalDate(state.renewsOn)}.`}
          href="/my-meds"
          label="Go to My Meds"
        />
      ) : null}
      {state.kind === "submitted" ? (
        <Notice
          title="Check-in received"
          body={
            state.continueTreatment
              ? `Your provider can review how you are doing on ${state.medicineName} before this renewal is processed.`
              : `Your provider will review your request to stop ${state.medicineName} before the renewal goes through.`
          }
          details={state.progress}
          href="/dashboard"
          label="Back to dashboard"
        />
      ) : null}
      {state.kind === "form" ? (
        <RenewalCheckinForm
          medicineId={medicineId}
          subscriptionId={params.subscription}
          medicineName={state.medicineName}
          variantId={params.variant}
          packageId={params.package}
          from={params.from}
          declined={state.declined}
          defaults={state.defaults}
          bmi={{
            heightCm: state.bmi.heightCm,
            starting: state.bmi.starting,
            previous: state.bmi.previous,
          }}
        />
      ) : null}
    </main>
  );
}

function Notice({
  title,
  body,
  details,
  href,
  label,
}: {
  title: string;
  body: string;
  details?: string[];
  href: string;
  label: string;
}) {
  return (
    <section className="rounded-[20px] border border-[#E8EEED] bg-white p-5 sm:p-8">
      <h1 className="text-xl font-medium tracking-[-0.4px] text-[#152A51] sm:text-2xl">{title}</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#152A51]/80 sm:text-base">{body}</p>
      {details && details.length > 0 ? (
        <ul className="mt-4 max-w-xl space-y-1 text-sm text-[#152A51]">
          {details.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
      <Link
        href={href}
        className="mt-6 inline-flex h-[46px] items-center justify-center rounded-full bg-[#152A51] px-6 text-sm font-medium text-white hover:bg-[#152A51]/90"
      >
        {label}
      </Link>
    </section>
  );
}
