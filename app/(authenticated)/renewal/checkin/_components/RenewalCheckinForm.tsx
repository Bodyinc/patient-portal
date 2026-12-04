"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";

import { submitRenewalCheckin } from "@/lib/actions/renewal-checkin";
import { fromHeightCm } from "@/lib/intake/conversions";
import { currentSnapshot, progressLines, type BmiSnapshot } from "@/lib/orders/bmi-progress";

type RenewalCheckinAnswers = {
  feeling: string;
  sideEffects: string;
  medicalChanges: string;
  continueTreatment: boolean;
  weightLbs?: number;
};

type BmiProgress = {
  heightCm: number | null;
  starting: BmiSnapshot | null;
  previous: BmiSnapshot | null;
};

const fieldClass =
  "w-full min-w-0 rounded-[14px] border border-transparent bg-[#E8EEED] px-4 py-3 text-sm text-[#152A51] outline-none placeholder:text-[#152A51]/40 focus:border-[#152A51]/30";

type RenewalCheckinFormProps = {
  medicineId: string;
  subscriptionId?: string;
  medicineName: string;
  variantId?: string;
  packageId?: string;
  from?: string;
  declined: boolean;
  defaults: RenewalCheckinAnswers | null;
  bmi: BmiProgress;
};

export default function RenewalCheckinForm({
  medicineId,
  subscriptionId,
  medicineName,
  variantId,
  packageId,
  from,
  declined,
  defaults,
  bmi,
}: RenewalCheckinFormProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ href: string; message: string; progress: string[] } | null>(
    null,
  );
  const [feeling, setFeeling] = useState(defaults?.feeling ?? "");
  const [sideEffects, setSideEffects] = useState(defaults?.sideEffects ?? "");
  const [medicalChanges, setMedicalChanges] = useState(defaults?.medicalChanges ?? "");
  const [continueTreatment, setContinueTreatment] = useState<boolean | null>(
    defaults?.continueTreatment ?? null,
  );
  const [weightLbs, setWeightLbs] = useState(
    defaults?.weightLbs && defaults.weightLbs > 0 ? String(defaults.weightLbs) : "",
  );
  const [heightFeet, setHeightFeet] = useState("");
  const [heightInches, setHeightInches] = useState("");
  const knownHeight = bmi.heightCm && bmi.heightCm > 0 ? fromHeightCm(bmi.heightCm) : null;
  const weightNumber = Number(weightLbs);
  const preview = currentSnapshot({
    heightCm: bmi.heightCm,
    heightFeet: Number(heightFeet),
    heightInches: Number(heightInches),
    weightLbs: weightNumber,
  });
  const previewLines = preview
    ? progressLines({
        starting: bmi.starting,
        previous: bmi.previous,
        current: preview.snapshot,
      })
    : [];

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (continueTreatment === null) {
      setError("Tell us whether you want to continue this treatment.");
      return;
    }
    if (!weightNumber || weightNumber <= 0) {
      setError("Enter your current weight.");
      return;
    }
    if (!bmi.heightCm && (heightFeet.trim() === "" || heightInches.trim() === "")) {
      setError("Enter your height and current weight.");
      return;
    }
    startTransition(async () => {
      const result = await submitRenewalCheckin({
        medicineId,
        subscriptionId,
        variantId,
        packageId,
        from,
        feeling,
        sideEffects,
        medicalChanges,
        continueTreatment,
        weightLbs: weightNumber,
        heightFeet: bmi.heightCm ? undefined : Number(heightFeet),
        heightInches: bmi.heightCm ? undefined : Number(heightInches),
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setDone({ href: result.href, message: result.message, progress: result.progress });
    });
  }

  if (done) {
    return (
      <section className="rounded-[20px] border border-[#E8EEED] bg-white p-5 sm:p-8">
        <h1 className="text-xl font-medium tracking-[-0.4px] text-[#152A51] sm:text-2xl">
          Check-in received
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#152A51]/80 sm:text-base">
          {done.message}
        </p>
        {done.progress.length > 0 ? (
          <ul className="mt-4 max-w-xl space-y-1 text-sm text-[#152A51]">
            {done.progress.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : null}
        <Link
          href={done.href}
          className="mt-6 inline-flex h-[46px] items-center justify-center rounded-full bg-[#152A51] px-6 text-sm font-medium text-white hover:bg-[#152A51]/90"
        >
          Continue
        </Link>
      </section>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[20px] border border-[#E8EEED] bg-white p-5 sm:p-8"
    >
      <h1 className="text-xl font-medium tracking-[-0.4px] text-[#152A51] sm:text-2xl">
        Renewal check-in
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#152A51]/80 sm:text-base">
        Before your {medicineName} renewal is processed, your provider needs a short update on how
        you are doing.
      </p>
      {declined ? (
        <p className="mt-4 rounded-[14px] bg-[#F3F6F6] px-4 py-3 text-sm leading-relaxed text-[#152A51]/80">
          You said you do not want to continue. Update your answers if that was a mistake. Otherwise
          your provider will review this before the renewal goes through.
        </p>
      ) : null}

      <label className="mt-6 block text-sm font-medium text-[#152A51]">
        How are you feeling on your current treatment?
        <textarea
          required
          value={feeling}
          onChange={(event) => setFeeling(event.target.value)}
          rows={3}
          maxLength={2000}
          className={`${fieldClass} mt-2`}
        />
      </label>

      <label className="mt-5 block text-sm font-medium text-[#152A51]">
        Have you had any side effects since your last visit?
        <textarea
          required
          value={sideEffects}
          onChange={(event) => setSideEffects(event.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="Write none if you have not had any."
          className={`${fieldClass} mt-2`}
        />
      </label>

      <label className="mt-5 block text-sm font-medium text-[#152A51]">
        Any changes to your health, medications, or conditions?
        <textarea
          required
          value={medicalChanges}
          onChange={(event) => setMedicalChanges(event.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="Write none if nothing has changed."
          className={`${fieldClass} mt-2`}
        />
      </label>

      <div className="mt-5">
        <p className="text-sm font-medium text-[#152A51]">Weight and BMI</p>
        <p className="mt-1 text-sm leading-relaxed text-[#152A51]/70">
          Your provider compares this with your starting weight
          {knownHeight ? ` at ${knownHeight.feet} ft ${knownHeight.inches} in` : ""}.
        </p>
        {bmi.starting ? (
          <p className="mt-2 text-sm text-[#152A51]">
            Starting: {bmi.starting.weightLbs} lb
            {bmi.starting.bmi != null ? ` · BMI ${bmi.starting.bmi}` : ""}
          </p>
        ) : null}
        {bmi.previous &&
        (!bmi.starting ||
          bmi.previous.weightLbs !== bmi.starting.weightLbs ||
          bmi.previous.bmi !== bmi.starting.bmi) ? (
          <p className="mt-1 text-sm text-[#152A51]">
            Last check-in: {bmi.previous.weightLbs} lb
            {bmi.previous.bmi != null ? ` · BMI ${bmi.previous.bmi}` : ""}
          </p>
        ) : null}
        {knownHeight ? null : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <label className="text-sm font-medium text-[#152A51]">
              Height (feet)
              <input
                required
                type="number"
                min={3}
                max={8}
                inputMode="numeric"
                value={heightFeet}
                onChange={(event) => setHeightFeet(event.target.value)}
                className={`${fieldClass} mt-2`}
              />
            </label>
            <label className="text-sm font-medium text-[#152A51]">
              Height (inches)
              <input
                required
                type="number"
                min={0}
                max={11}
                inputMode="numeric"
                value={heightInches}
                onChange={(event) => setHeightInches(event.target.value)}
                className={`${fieldClass} mt-2`}
              />
            </label>
          </div>
        )}
        <label className="mt-3 block text-sm font-medium text-[#152A51]">
          Current weight (lb)
          <input
            required
            type="number"
            min={1}
            max={1500}
            inputMode="decimal"
            value={weightLbs}
            onChange={(event) => setWeightLbs(event.target.value)}
            className={`${fieldClass} mt-2`}
          />
        </label>
        {previewLines.length > 0 ? (
          <ul className="mt-3 space-y-1 rounded-[14px] bg-[#F3F6F6] px-4 py-3 text-sm text-[#152A51]">
            {previewLines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : null}
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-medium text-[#152A51]">
          Do you want to continue this treatment?
        </legend>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label className="flex items-center gap-2 text-sm text-[#152A51]">
            <input
              type="radio"
              name="continue"
              checked={continueTreatment === true}
              onChange={() => setContinueTreatment(true)}
            />
            Yes, continue
          </label>
          <label className="flex items-center gap-2 text-sm text-[#152A51]">
            <input
              type="radio"
              name="continue"
              checked={continueTreatment === false}
              onChange={() => setContinueTreatment(false)}
            />
            No, I want to stop
          </label>
        </div>
      </fieldset>

      {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-6 inline-flex h-[46px] items-center justify-center rounded-full bg-[#152A51] px-6 text-sm font-medium text-white hover:bg-[#152A51]/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Saving..." : "Submit check-in"}
      </button>
    </form>
  );
}
