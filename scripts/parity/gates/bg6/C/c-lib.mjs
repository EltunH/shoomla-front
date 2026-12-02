// Gate BG6 checker C (exports) shared helpers: the export drawer, a captured download parsed as the app's CSV, and the
// scratch folder for files. Read-only: writes go only to the page's own MSW mock and to OUT (outside the repo).
import { readFileSync, writeFileSync } from 'node:fs';
import { show, wait } from '../lib.mjs';

export const OUT =
  process.env.C_OUT ??
  'C:/Users/user/AppData/Local/Temp/claude/df43b7be18aff3ee/da177271-5282-467e-b095-8a154007f6de/scratchpad/bg6/C/files';
export const width = Number(process.argv[2] ?? 1280);
export const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
export const drawer = (p) => p.getByRole('dialog', { name: 'Hesabat ixracı' });
export const typeSel = (p) => drawer(p).getByRole('combobox', { name: 'Hesabat tipi' });
export const exportBtn = (p) => drawer(p).getByRole('button', { name: 'İxrac et', exact: true });
export const hint = async (p) => {
  const t = await drawer(p).innerText();
  return t.split('\n').find((x) => /sətir\. «İxrac et»|gözlənilir|sayılır/.test(x)) ?? null;
};
export const options = (p) => typeSel(p).locator('option').evaluateAll((o) => o.map((x) => x.value));
export async function openExport(p) {
  await p.getByRole('button', { name: 'İxrac', exact: true }).first().click();
  await drawer(p).waitFor({ timeout: 8000 });
  await wait(p, 900);
}
/** Parses a CSV text the way the app writes it (BOM, every value quoted, «;», CRLF). */
export function parse(text) {
  const bom = text.charCodeAt(0) === 0xfeff;
  const body = bom ? text.slice(1) : text;
  const lines = body.split('\r\n');
  const lfOnly = body.replace(/\r\n/g, '').includes('\n');
  const allQuoted = lines.every((l) => l === '' || (l.startsWith('"') && l.endsWith('"')));
  const rows = lines.map((l) => l.slice(1, -1).split('";"').map((c) => c.replace(/""/g, '"')));
  return { bom, lfOnly, allQuoted, trailingNewline: body.endsWith('\r\n'), rows };
}
/** Clicks «İxrac et», captures the file (saved under OUT/<tag>-<name>), returns its facts. */
export async function download(p, tag) {
  const [dl] = await Promise.all([
    p.waitForEvent('download', { timeout: 8000 }).catch(() => null),
    exportBtn(p).click(),
  ]);
  await wait(p, 400);
  const toastText = await p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
  if (!dl) return { file: null, toasts: toastText, drawerOpen: await drawer(p).isVisible() };
  const raw = readFileSync(await dl.path(), 'utf8');
  const saved = `${OUT}/${tag}-${dl.suggestedFilename()}`;
  writeFileSync(saved, raw, 'utf8');
  const f = parse(raw);
  return {
    name: dl.suggestedFilename(),
    saved,
    bom: f.bom,
    allQuoted: f.allQuoted,
    lfOnly: f.lfOnly,
    trailingNewline: f.trailingNewline,
    rows: f.rows.length - 1,
    head: f.rows[0].join(';'),
    first: f.rows.slice(1, 3).map((r) => r.join(';')),
    parsed: f.rows,
    toasts: toastText,
    drawerOpen: await drawer(p).isVisible(),
  };
}
export const brief = (f) => (f && f.parsed ? (({ parsed: _p, ...rest }) => rest)(f) : f);
/** The distinct values of a column by its header name. */
export const distinct = (f, col) => {
  const i = f.parsed[0].indexOf(col);
  return i < 0 ? `(no column ${col})` : [...new Set(f.parsed.slice(1).map((r) => r[i]))].slice(0, 25);
};
/** Calls the app's own export client inside the page (same module instance, same bearer): status of a type's file. */
export const directFile = (p, type, query) =>
  p.evaluate(
    async ([type, query]) => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/features/exports/api/exportsApi.ts'));
      const mod = await import(url ?? '/src/features/exports/api/exportsApi.ts');
      try {
        const f = await mod.exportsApi.file(type, query);
        const text = typeof f.content === 'string' ? f.content : new TextDecoder().decode(f.content);
        const lines = text.replace(/^\uFEFF/, '').split('\r\n');
        const cells = lines.map((l) => l.slice(1, -1).split('";"'));
        const bi = cells[0].indexOf('Ba\u011F');
        return { ok: true, fileName: f.fileName, head: lines[0], rows: lines.length - 1, bags: bi < 0 ? null : [...new Set(cells.slice(1).map((r) => r[bi]))] };
      } catch (e) {
        return { ok: false, status: e?.status ?? null, code: e?.code ?? null, message: String(e?.message ?? e).slice(0, 120) };
      }
    },
    [type, query],
  );
