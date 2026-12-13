import "server-only";

import { googleRequest } from "@/lib/sync/google-sheets";
import { normalizeMatchId } from "@/lib/sync/google-sheets";

const GOOGLE_SHEETS_API = "https://sheets.googleapis.com/v4/spreadsheets";

type SpreadsheetSheet = {
  properties?: {
    sheetId?: number;
    title?: string;
  };
};

export type LiveCompSheetResult = {
  spreadsheetId: string;
  sheetTitle: string;
  gid: number;
  sourceRowCount: number;
  uniqueMatchCount: number;
  duplicateCount: number;
  invalidRowCount: number;
  matchIds: string[];
};

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not configured.`);
  return value;
}

function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replaceAll("-", " ")
    .replaceAll("_", " ")
    .split(" ")
    .filter(Boolean)
    .join(" ");
}
/**
 * Reads the Live Comp match ID list from the configured Google Sheets tab.
 * The spreadsheet is read-only; this function never writes to the source sheet.
 */
export async function readLiveCompMatchIds(): Promise<LiveCompSheetResult> {
  const spreadsheetId = requiredEnv("LIVE_COMP_SPREADSHEET_ID");
  const gidRaw = requiredEnv("LIVE_COMP_GID");
  const gid = Number(gidRaw);

  if (!Number.isSafeInteger(gid) || gid < 0) {
    throw new Error("LIVE_COMP_GID must be a valid non-negative sheet ID.");
  }

  const metadataUrl = new URL(`${GOOGLE_SHEETS_API}/${encodeURIComponent(spreadsheetId)}`);
  metadataUrl.searchParams.set("fields", "sheets(properties(sheetId,title))");
  const metadata = await googleRequest<{ sheets?: SpreadsheetSheet[] }>(metadataUrl.toString());
  const sheet = (metadata.sheets ?? []).find((item) => item.properties?.sheetId === gid);
  const sheetTitle = sheet?.properties?.title?.trim();

  if (!sheetTitle) {
    throw new Error("The configured Live Comp GID was not found in the spreadsheet.");
  }

  // A1 notation requires quoting tab titles that contain spaces or punctuation.
  const quotedSheetTitle = sheetTitle.replace(/'/g, "''");
  const range = `'${quotedSheetTitle}'!A1:A`;
  // Encode A1 notation as a single path segment, including characters left
  // unescaped by encodeURIComponent, so the API cannot misparse the tab title.
  const encodedRange = encodeURIComponent(range).replace(/[!'()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  );
  const valuesUrl = `${GOOGLE_SHEETS_API}/${encodeURIComponent(spreadsheetId)}/values/${encodedRange}?valueRenderOption=FORMATTED_VALUE`;
  const payload = await googleRequest<{ values?: unknown[][] }>(valuesUrl);
  const matrix = payload.values ?? [];

  if (matrix.length === 0) {
    return {
      spreadsheetId,
      sheetTitle,
      gid,
      sourceRowCount: 0,
      uniqueMatchCount: 0,
      duplicateCount: 0,
      invalidRowCount: 0,
      matchIds: [],
    };
  }

  const firstCell = normalizeHeader(matrix[0]?.[0]);
  const hasHeader = ["match id", "matchid", "id"].includes(firstCell);
  const dataRows = matrix.slice(hasHeader ? 1 : 0);
  const matchIds: string[] = [];
  const seen = new Set<string>();
  let duplicateCount = 0;
  let invalidRowCount = 0;

  for (const row of dataRows) {
    const raw = row?.[0];
    if (raw == null || String(raw).trim() === "") continue;
    const matchId = normalizeMatchId(raw);
    if (!matchId) {
      invalidRowCount += 1;
      continue;
    }
    if (seen.has(matchId)) {
      duplicateCount += 1;
      continue;
    }
    seen.add(matchId);
    matchIds.push(matchId);
  }

  return {
    spreadsheetId,
    sheetTitle,
    gid,
    sourceRowCount: dataRows.length,
    uniqueMatchCount: matchIds.length,
    duplicateCount,
    invalidRowCount,
    matchIds,
  };
}
