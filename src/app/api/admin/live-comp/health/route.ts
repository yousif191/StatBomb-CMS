import "server-only";

import { NextResponse } from "next/server";
import { requireExpectedAdmin } from "@/lib/expected/api";
import { readLiveCompMatchIds } from "@/lib/live-comp/sheet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Admin-only diagnostic for validating the Live Comp Google Sheets source.
 * Returns counts and a small sample only; it does not write to Sheets or Supabase.
 */
export async function GET(): Promise<NextResponse> {
  const access = await requireExpectedAdmin();
  if (!access.ok) return access.response;

  try {
    const result = await readLiveCompMatchIds();
    return NextResponse.json({
      ok: true,
      source: {
        configured: true,
        sheetTitle: result.sheetTitle,
        gid: result.gid,
      },
      read: {
        sourceRowCount: result.sourceRowCount,
        uniqueMatchCount: result.uniqueMatchCount,
        duplicateCount: result.duplicateCount,
        invalidRowCount: result.invalidRowCount,
        sampleMatchIds: result.matchIds.slice(0, 20),
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Live Comp source could not be read.",
      },
      { status: 500 }
    );
  }
}
