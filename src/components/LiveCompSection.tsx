import type { LiveCompMatchStatus } from "@/lib/live-comp/lookup";

export function LiveCompSection({ status }: { status: LiveCompMatchStatus }) {
  if (status.isLiveComp) {
    return (
      <section
        role="status"
        aria-label="Live Comp match warning"
        className="relative overflow-hidden rounded-xl border border-cyan-300/60 bg-gradient-to-r from-[#063b43] via-[#07312f] to-[#06231f] p-4 shadow-lg shadow-cyan-950/30 ring-1 ring-cyan-200/10 sm:p-5"
      >
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-300 via-sky-400 to-emerald-300" />
        <div className="flex flex-wrap items-start gap-3">
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-200/40 bg-cyan-200/10 text-xl text-cyan-100">⚡</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold tracking-wide text-white">LIVE COMP MATCH</h2>
              <span className="rounded-full border border-cyan-200/40 bg-cyan-200/10 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.14em] text-cyan-100">Special attention</span>
            </div>
            <p className="mt-1 text-sm font-semibold leading-5 text-cyan-50">
              This match is part of the Live Comp list.
            </p>
            <p className="mt-1 text-xs leading-5 text-chalk-100">
              Live Comp matches are handled after the live event. Please give this assignment extra attention and follow its specific instructions.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (!status.sourceAvailable) {
    return (
      <p role="status" className="rounded-lg border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-xs leading-5 text-amber-100">
        Live Comp status could not be verified right now. Check with Admin before treating this match as a standard assignment.
      </p>
    );
  }

  return null;
}
