import { extractText, getDocumentProxy } from "unpdf";
import { readFile } from "node:fs/promises";

/** One text fragment with its position on the page (PDF user space). */
export interface Cell {
  str: string;
  x: number;
  y: number;
}

/** A visual row: cells sharing (approximately) one baseline, left→right. */
export interface Row {
  y: number;
  cells: Cell[];
  text: string;
}

export interface PdfContent {
  /** Plain text per page, split into trimmed non-empty lines. */
  pageLines: string[][];
  /** Positioned rows per page, for table parsing. */
  pageRows: Row[][];
}

const Y_TOLERANCE = 4;

export async function readPdf(path: string): Promise<PdfContent> {
  const buf = await readFile(path);
  const pdf = await getDocumentProxy(new Uint8Array(buf));

  const { text } = await extractText(pdf, { mergePages: false });
  const pageLines = (text as string[]).map((page) =>
    page
      .split("\n")
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter((l) => l !== "")
  );

  const pageRows: Row[][] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const items = tc.items as { str?: string; transform?: number[] }[];
    const cells: Cell[] = items
      .filter((it) => typeof it.str === "string" && it.str.trim() !== "" && it.transform)
      .map((it) => ({
        str: it.str!.trim(),
        x: it.transform![4],
        y: it.transform![5],
      }));
    cells.sort((a, b) => b.y - a.y || a.x - b.x);
    const rows: Row[] = [];
    for (const cell of cells) {
      const row = rows[rows.length - 1];
      if (row && Math.abs(cell.y - row.y) <= Y_TOLERANCE) {
        row.cells.push(cell);
      } else {
        rows.push({ y: cell.y, cells: [cell], text: "" });
      }
    }
    for (const row of rows) {
      row.cells.sort((a, b) => a.x - b.x);
      row.text = row.cells.map((c) => c.str).join(" ");
    }
    pageRows.push(rows);
  }

  return { pageLines, pageRows };
}
