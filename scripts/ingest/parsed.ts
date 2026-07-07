import type {
  CommentPromptDef,
  LikertItem,
  Modality,
} from "../../lib/types";

/** Result of parsing one source PDF (one term offering). */
export interface ParsedFile {
  sourceFile: string; // relative to data/
  courseTitle: string;
  instructor: string;
  term: {
    id: string;
    year: number;
    term: string;
    sortKey: number;
    modality: Modality;
    enrolled: number;
    respondents: number;
    contextNotes: string[];
  };
  items: LikertItem[];
  responses: { itemId: string; counts: number[]; reconstructed?: boolean }[];
  prompts: CommentPromptDef[];
  comments: { promptId: string; text: string }[];
  warnings: string[];
  infos: string[];
}
