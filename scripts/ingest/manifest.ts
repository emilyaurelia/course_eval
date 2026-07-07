/**
 * Facts about the source data that are not printed inside the PDFs:
 * which folder belongs to which course, institution metadata, and
 * per-file confound annotations (P10) that a parser cannot infer.
 */

export interface CourseConfig {
  id: string;
  dir: string; // relative to data/
  code: string;
  institution: string;
  /** Primary instructor shown in the course header. */
  instructor: string;
}

export const COURSES: CourseConfig[] = [
  {
    id: "hcde313",
    dir: "313",
    code: "HCDE 313",
    institution: "University of Washington",
    instructor: "Gary Hsieh",
  },
  {
    id: "hcde538",
    dir: "538",
    code: "HCDE 538",
    institution: "University of Washington",
    instructor: "Gary Hsieh",
  },
  {
    id: "cs106",
    dir: "cs106",
    code: "CS106",
    institution: "Singapore Management University",
    instructor: "Tony Tang",
  },
  {
    id: "cor-is1704",
    dir: "cor-is1704",
    code: "COR-IS1704",
    institution: "Singapore Management University",
    instructor: "Tony Tang",
  },
];

/** Per-file corrections keyed by source path (relative to data/). */
export interface FileOverride {
  contextNotes?: string[];
  /** Who this report evaluates, when the PDF itself doesn't say. */
  instructor?: string;
}

export const FILE_OVERRIDES: Record<string, FileOverride> = {
  "538/Hsieh-SP17-HCDE598A.pdf": {
    contextNotes: [
      "Offered as HCDE 598 (special topics) before the course became HCDE 538",
    ],
  },
  "538/Colusso-AU22-HCDE538A.pdf": {
    instructor: "Lucas Colusso",
    contextNotes: [
      "This report evaluates co-instructor Lucas Colusso, not Gary Hsieh",
    ],
  },
  "538/Colusso-AU23-HCDE538A.pdf": {
    instructor: "Lucas Colusso",
    contextNotes: [
      "This report evaluates co-instructor Lucas Colusso, not Gary Hsieh",
    ],
  },
};
