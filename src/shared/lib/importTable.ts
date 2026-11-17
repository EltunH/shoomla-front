// The import modal's client side (map wiki/prototype/Registry Import Logic.md §3.1, «pure client work may stay»):
// pasted text or a file becomes a table, the first line is the header or not, and the columns map to fields. Every
// status and error of a row is the backend's (dry run, AN-9).

export type ImportRow = {
  /** The row's line in the text (blank lines dropped). */ line: number;
  cells: string[];
};
export type ImportTable = { header: string[] | null; body: ImportRow[]; columnCount: number };

/** A cell list of one line: tab lines split plainly; «;» / «,» lines honour `"` quotes and `""` (P:9428-9434). */
function splitLine(line: string, delimiter: string) {
  if (delimiter === '\t') return line.split('\t').map((cell) => cell.trim());
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line.charAt(i);
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      cells.push(cell.trim());
      cell = '';
    } else cell += char;
  }
  cells.push(cell.trim());
  return cells;
}

/**
 * CR removed, blank lines dropped, one leading «'» dropped from each cell; the delimiter comes from the first line: a tab if it has one, else «;» when it
 * splits into more parts than «,», else «,». With `hasHeader` line 1 is the header and the rows count from 2.
 */
export function readImportTable(raw: string, hasHeader: boolean): ImportTable {
  const lines = raw
    .replace(/\r/g, '')
    .split('\n')
    .filter((line) => line.trim() !== '');
  const first = lines[0] ?? '';
  const delimiter = first.includes('\t')
    ? '\t'
    : first.split(';').length > first.split(',').length
      ? ';'
      : ',';
  // One leading «'» goes: the export guards formula-like cells with it (AN-195), so its file reads back (owner Q169 a).
  const rows = lines.map((line) =>
    splitLine(line, delimiter).map((cell) => cell.replace(/^'/, '')),
  );
  const columnCount = Math.max(0, ...rows.map((cells) => cells.length));
  const [header = [], ...rest] = rows;
  return hasHeader && rows.length > 0
    ? { header, body: rest.map((cells, i) => ({ line: i + 2, cells })), columnCount }
    : { header: null, body: rows.map((cells, i) => ({ line: i + 1, cells })), columnCount };
}

/** Azerbaijani lower case: «İ» → «i», «I» → «ı» (JS alone gives «i̇» and «i»). */
const fold = (text: string) => text.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();

/**
 * The auto mapping (P:9440-9443), one column index per field, −1 = none: with a header the first header that contains
 * one of the field's synonyms; without one field i takes column i when it exists.
 */
export function autoMapColumns(synonyms: readonly (readonly string[])[], table: ImportTable) {
  const { header } = table;
  if (!header) return synonyms.map((_, i) => (i < table.columnCount ? i : -1));
  const folded = header.map(fold);
  return synonyms.map((words) =>
    folded.findIndex((cell) => words.some((word) => cell.includes(word))),
  );
}

/** An Excel sheet (owner Q166 b) as the tab text a paste from Excel gives; a line break in a cell becomes a space. */
export function sheetToText(rows: readonly (readonly unknown[])[]) {
  const text = (value: unknown) =>
    value instanceof Date
      ? value.toISOString().slice(0, 10)
      : typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
        ? String(value).replace(/[\t\r\n]+/g, ' ')
        : '';
  return rows.map((row) => row.map(text).join('\t')).join('\n');
}
