// A3-rest FW-07: the fertigation checkbox of the complete dialog on an irrigation line, prototype or app.
// Map: wiki/prototype/Field Work Complete Materials Logic.md §4. The prototype side clones the owner's irrigation entry
// Sİ-068 of Quba Bağı as a pending «Sİ-203» (as scripts/parity/fw/complete.mjs); the app side uses the mock's Sİ-016.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/fert.mjs [proto|app] [width]
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

if (side === 'proto') {
  const src = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  const u = typeof src['agriUserData.v1'] === 'string' ? JSON.parse(src['agriUserData.v1']) : src['agriUserData.v1'];
  const w = u.fwList.find((x) => x.docNo === 'Sİ-068');
  const { actual, water, mats, attendees, ...rest } = w;
  void actual, water, mats, attendees;
  u.fwList = [{ ...rest, id: '920300000000-0', docNo: 'Sİ-203', status: 'gözləyir', date: '05.11.2026', groupId: 920300000000, groupN: 1 }, ...u.fwList];
  const tmp = join(tmpdir(), 'fw-fert-seed.json');
  writeFileSync(tmp, JSON.stringify({ ...src, 'agriUserData.v1': JSON.stringify(u) }));
  process.env.SHOOMLA_OWNER_DATA = tmp;
}
const { chromium } = await import('@playwright/test');
const { open } = await import('../a3-sz/gate-s1/lib.mjs');
const { protoNav } = await import('../a3-pl/gate/h.mjs');
const browser = await chromium.launch();

const read = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const card = document.querySelector('[role="dialog"]') ?? [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    if (!card) return null;
    const box = [...card.querySelectorAll('input[type="checkbox"]')].find((i) => /fertiqasiya/.test(i.closest('label')?.innerText ?? ''));
    const label = box?.closest('label');
    const css = (e, props) => {
      if (!e) return null;
      const c = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      const o = { w: Math.round(r.width), h: Math.round(r.height) };
      for (const k of props) o[k] = c[k];
      return o;
    };
    return {
      label: label ? { text: label.innerText.replace(/\s*\n\s*/g, ' | '), ...css(label, ['backgroundColor', 'borderTopColor', 'borderRadius', 'paddingTop', 'paddingLeft', 'minHeight']) } : null,
      box: box ? { checked: box.checked, ...css(box, ['accentColor']) } : null,
      matBlock: /MATERİAL SƏRFİ/.test(card.innerText),
      matRows: [...card.querySelectorAll('input')].filter((i) => vis(i) && /kq|ml|L|ədəd/.test(i.closest('div')?.innerText ?? '') && i.type !== 'checkbox').length,
      fertNote: /Fertiqasiya — çən yoxdur/.test(card.innerText),
      tank: /Çən sayı/.test(card.innerText),
      gate: (card.innerText.match(/[^\n]*material tələb edən işdir[^\n]*/) ?? [null])[0],
    };
  });

try {
  const p = await open(browser, side, width, side === 'proto' ? { noNav: true } : {});
  if (side === 'proto') await protoNav(p, width, 'Sahə işləri');
  else {
    await p.goto('http://localhost:5173/field-work');
    await p.waitForTimeout(1000);
    const clear = p.getByRole('button', { name: 'Təmizlə' });
    if (await clear.count()) await clear.first().click();
  }
  await p.waitForTimeout(800);
  const no = side === 'proto' ? 'Sİ-203' : 'Sİ-016';
  await p.locator('tr', { hasText: no }).first().getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(800);
  show('F1 open', await read(p));
  const box = p.getByRole('checkbox', { name: /Suya gübrə \/ dərman qatılıb/ });
  await box.click();
  await p.waitForTimeout(600);
  show('F2 on', await read(p));
  await box.click();
  await p.waitForTimeout(600);
  show('F3 off', await read(p));
} finally {
  await browser.close();
}
