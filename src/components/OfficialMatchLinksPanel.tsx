"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addOfficialMatchUrl } from "@/lib/assignments/actions";
import type { MatchOfficialLinkRow } from "@/types/database.types";

interface OfficialMatchLinksPanelProps {
  assignmentId: string;
  links: MatchOfficialLinkRow[];
}

export function OfficialMatchLinksPanel({ assignmentId, links }: OfficialMatchLinksPanelProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    const cleanLabel = label.trim();
    const cleanUrl = url.trim();
    if (!cleanLabel) {
      setError("Enter a name for this link.");
      return;
    }
    try {
      const parsed = new URL(cleanUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("Invalid protocol");
    } catch {
      setError("Enter a valid URL starting with https:// or http://.");
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await addOfficialMatchUrl(assignmentId, cleanLabel, cleanUrl);
      if (result.error) {
        setError(result.error);
        return;
      }
      setSuccess(true);
      router.refresh();
      window.setTimeout(() => {
        setOpen(false);
        setSuccess(false);
        setLabel("");
        setUrl("");
      }, 900);
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {links.map((link) => (
          <a
            key={link.id}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            title={link.url}
            className="inline-flex items-center rounded-md border border-pitch-700 bg-pitch-900 px-3.5 py-2 text-xs font-semibold text-chalk-50 transition hover:border-clock-amber"
          >
            {link.label} ↗
          </a>
        ))}
        <button
          type="button"
          onClick={() => {
            setError(null);
            setSuccess(false);
            setOpen(true);
          }}
          className="inline-flex items-center rounded-md border border-clock-amber/60 bg-clock-amber px-3.5 py-2 text-xs font-bold text-pitch-950 transition hover:brightness-110"
        >
          + Add Official Link
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="official-links-title"
            className="w-full max-w-lg space-y-4 rounded-xl border border-pitch-700 bg-pitch-900 p-5 shadow-2xl sm:p-6">
            <div>
              <h2 id="official-links-title" className="font-display text-xl font-semibold text-chalk-50">Add Official Match Link</h2>
              <p className="mt-1 text-sm text-chalk-200">Add a named link. It will be shared with every collector and the admin team working on this match.</p>
            </div>
            {success ? (
              <div className="rounded border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-200">
                Link saved and shared with the team.
              </div>
            ) : (
              <>
                <div>
                  <label htmlFor="official-link-label" className="block text-sm font-medium text-chalk-200">Link Name</label>
                  <input id="official-link-label" value={label} onChange={(event) => setLabel(event.target.value)}
                    maxLength={80} placeholder="e.g. Official Website, Lineups, Live Stats"
                    disabled={isPending}
                    className="mt-2 w-full rounded-md border border-pitch-700 bg-pitch-950 px-3 py-2.5 text-sm text-chalk-50 placeholder:text-chalk-300/60 focus:border-clock-amber focus:outline-none disabled:opacity-50" />
                </div>
                <div>
                  <label htmlFor="official-link-url" className="block text-sm font-medium text-chalk-200">URL</label>
                  <input id="official-link-url" type="url" inputMode="url" autoComplete="url" value={url}
                    onChange={(event) => setUrl(event.target.value)} placeholder="https://..."
                    disabled={isPending}
                    className="mt-2 w-full rounded-md border border-pitch-700 bg-pitch-950 px-3 py-2.5 text-sm text-chalk-50 placeholder:text-chalk-300/60 focus:border-clock-amber focus:outline-none disabled:opacity-50" />
                </div>
                {error && <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button type="button" onClick={() => setOpen(false)} disabled={isPending}
                    className="rounded-md border border-pitch-700 px-4 py-2 text-sm text-chalk-200 hover:border-chalk-200 disabled:opacity-50">Cancel</button>
                  <button type="button" onClick={handleSave} disabled={isPending || !label.trim() || !url.trim()}
                    className="rounded-md bg-clock-amber px-4 py-2 text-sm font-bold text-pitch-950 hover:brightness-110 disabled:opacity-50">
                    {isPending ? "Saving..." : "Save Link"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
