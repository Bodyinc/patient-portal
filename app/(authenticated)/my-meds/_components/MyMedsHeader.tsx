"use client";

import NotificationBell from "../../_components/NotificationBell";
import PatientAvatarLink from "../../_components/PatientAvatarLink";

type MyMedsHeaderProps = {
  fullName: string;
  patientId: string;
  avatarUrl: string | null;
};

export default function MyMedsHeader({ fullName, patientId, avatarUrl }: MyMedsHeaderProps) {
  return (
    <section className="mb-4 rounded-[20px] bg-[#F3F6F6] px-6 py-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-medium tracking-[-0.5px] text-[#152A51] sm:text-2xl lg:text-[28px]">
            My Meds
          </h1>
          <p className="max-w-xl text-sm text-[#152A51]/80 sm:text-[15px]">
            Manage your medications, refill requests, and track your treatment progress.
          </p>
        </div>
        <div className="flex items-center justify-between gap-3 sm:justify-end sm:gap-4">
          <NotificationBell />
          <div className="flex min-w-0 items-center gap-3">
            <PatientAvatarLink fullName={fullName} avatarUrl={avatarUrl} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[#152A51] sm:text-base">{fullName}</p>
              <p className="truncate text-xs text-[#152A51]/60 sm:text-sm">
                Patient ID: {patientId}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
