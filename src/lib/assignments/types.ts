import type { AssignmentRow, MatchOfficialLinkRow, MatchRow } from "@/types/database.types";

export type AssignmentWithMatch = AssignmentRow & { match: MatchRow & { official_links?: MatchOfficialLinkRow[] } };
