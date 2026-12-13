import "server-only";

import { unstable_cache } from "next/cache";
import { normalizeMatchId } from "@/lib/sync/google-sheets";
import { readLiveCompMatchIds } from "./sheet";

export type LiveCompMatchStatus = {
  isLiveComp: boolean;
  sourceAvailable: boolean;
};

const getCachedLiveCompMatchIds = unstable_cache(
  async () => {
    const startedAt = Date.now();
    try {
      const result = await readLiveCompMatchIds();
      console.info("[live-comp] cache_refresh_succeeded", {
        durationMs: Date.now() - startedAt,
        sourceRowCount: result.sourceRowCount,
        uniqueMatchCount: result.uniqueMatchCount,
        duplicateCount: result.duplicateCount,
        invalidRowCount: result.invalidRowCount,
      });
      return result.matchIds;
    } catch (error) {
      console.warn("[live-comp] cache_refresh_failed", {
        durationMs: Date.now() - startedAt,
        errorName: error instanceof Error ? error.name : "UnknownError",
      });
      throw error;
    }
  },
  ["live-comp-match-ids-v1"],
  { revalidate: 300 }
);

/**
 * Checks whether a match belongs to the Live Comp list.
 * The source list is cached for five minutes to avoid a Google Sheets request
 * on every Admin/Collector page render.
 */
export async function getLiveCompMatchIds(): Promise<string[] | null> {
  try {
    return await getCachedLiveCompMatchIds();
  } catch {
    return null;
  }
}

export async function getLiveCompStatus(
  matchId: string | number | null | undefined
): Promise<LiveCompMatchStatus> {
  const normalizedId = normalizeMatchId(matchId);
  if (!normalizedId) return { isLiveComp: false, sourceAvailable: true };

  try {
    const matchIds = await getCachedLiveCompMatchIds();
    return {
      isLiveComp: matchIds.includes(normalizedId),
      sourceAvailable: true,
    };
  } catch {
    return { isLiveComp: false, sourceAvailable: false };
  }
}
