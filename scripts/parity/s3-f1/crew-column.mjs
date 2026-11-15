// S3 F1b inventory draft: the journal BRİQADA column (first text line of the cell) on the prototype (owner data,
// Quba Bağı, default range) and on the app (MSW seed, sahib@, Quba Bağı), plus the column header, cell box and font.
// Read-only: opens the journal only. Prototype row source `crew: w.crew` P:11043; app `lookups.crewText`
// (src/features/field-work/hooks/useFieldWorkLookups.ts:51).
// `probe` (proto only): this page's storage gets the first Quba entry's (Sİ-074) crew set to an «A + B · 5 nəfər» texts
// (never the owner file), to show the journal prints the stored text as it is.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-f1/crew-column.mjs proto|app [width] [probe]
import { chromium, openApp } from '../proto.mjs';
import { openFin, finFarm } from '../fin-a/lib.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();

const column = (p) =>
  p.evaluate(() => {
    const table = [...document.querySelectorAll('table')].find((t) => /BRİQADA|Briqada/i.test(t.innerText));
    if (!table) return { table: null, cards: [...document.querySelectorAll('body *')].filter((e) => e.offsetParent && /nəfər/.test(e.textContent) && e.children.length === 0).slice(0, 12).map((e) => e.textContent.trim()) };
    const heads = [...table.querySelectorAll('thead th, tr:first-child th')].map((h) => h.innerText.trim());
    const col = heads.findIndex((h) => /BRİQADA|Briqada/i.test(h));
    const rows = [...table.querySelectorAll('tbody tr')].map((tr) => tr.children[col]).filter(Boolean);
    return {
      heads,
      cells: rows.slice(0, 40).map((td) => {
        const r = td.getBoundingClientRect();
        const s = getComputedStyle(td);
        return `${td.innerText.split('\n')[0].trim()} | ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize}`;
      }),
      total: rows.length,
    };
  });

if (side === 'proto') {
  const probe = process.argv.includes('probe');
  const mutate = probe
    ? (u) => {
        for (const w of u.fwList) if (w.farm === 'f1') { w.crew = 'Həmyəlidən gələnlər + Göylərdən · 5 nəfər'; break; }
      }
    : undefined;
  const p = await openFin(browser, width, { noNav: true, mutate });
  await finFarm(p, 'Quba Bağı');
  if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(400); }
  await p.locator('.agri-nav', { hasText: 'Sahə işləri' }).first().click();
  await p.waitForTimeout(1200);
  console.log(JSON.stringify(await column(p), null, 1));
} else {
  const p = await openApp(browser, '/field-work', width, 900);
  await p.waitForTimeout(1500);
  console.log(JSON.stringify(await column(p), null, 1));
}
await browser.close();
