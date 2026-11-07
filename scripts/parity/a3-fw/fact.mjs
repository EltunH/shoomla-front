// A3-rest FW-02 / FW-03: the journal FAKT cell (harvest split, note, «Ləğv: reason») on the prototype or the app.
// Map: wiki/prototype/Field Work Journal Logic.md (P:15240, P:14825, P:1404).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/fact.mjs [proto|app] [width]
import { chromium } from '@playwright/test';
import { open, show } from '../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await open(browser, side, width, side === 'proto' ? { noNav: true } : {});
  if (side === 'proto') await protoNav(p, width, 'Sahə işləri');
  else {
    await p.goto('http://localhost:5173/field-work');
    await p.waitForTimeout(1000);
    const clear = p.getByRole('button', { name: 'Təmizlə' });
    if (await clear.count()) await clear.first().click();
  }
  await p.waitForTimeout(1000);
  const rows = await p.evaluate(() => {
    const table = [...document.querySelectorAll('table')].find((t) => /FAKT|Fakt/.test(t.innerText));
    if (!table) return null;
    const heads = [...table.rows[0].cells].map((h) => h.innerText.trim().toUpperCase());
    const fi = heads.findIndex((h) => h.includes('FAKT'));
    return [...table.rows].slice(1).map((r) => {
      const cells = [...r.children];
      const doc = (r.innerText.match(/Sİ-\d+/) ?? [''])[0];
      const fact = cells[fi];
      const c = fact ? getComputedStyle(fact) : null;
      return { doc, fact: fact ? fact.innerText.split('\n')[0].trim() : null, style: c ? `${c.fontSize} ${c.color}` : null };
    });
  });
  show('rows', (rows ?? []).length);
  show('first', (rows ?? []).slice(0, 3));
  const pick = (rows ?? []).filter((r) => /\(|Ləğv|·/.test(r.fact ?? ''));
  show('FAKT with split / note / cancel', pick.slice(0, 12));
} finally {
  await browser.close();
}
