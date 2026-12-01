// Gate BG1a round 1, checker A: the prototype's «Vahidlər» with the owner data (Sahib, Quba Bağı) at one width: the
// rows / cards, the base detail, «Yeni vahid» with a base unit's name («Kiloqram», «kq», «Ədəd.»), a user unit's case
// twin («TEST»), and the unit options of «Yeni material» / «Yeni əməliyyat» after a create.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg1a/A-units-proto.mjs [width=1280]
import { chromium } from '../../proto.mjs';
import { openAs, tab, toasts, show, wait } from '../../s3-rc/rc1-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const list = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0;
    const table = [...document.querySelectorAll('main table')].filter(vis).at(-1);
    if (table) return [...table.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.trim() || (td.querySelector('button') ? '[btn]' : '')).join(' | '));
    return [...document.querySelectorAll('main div')].filter((d) => vis(d) && getComputedStyle(d).borderRadius === '12px' && d.innerText.length < 120).map((d) => d.innerText.replace(/\n+/g, ' | '));
  });
const modalText = (p) =>
  p.evaluate(() => {
    const m = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && Number(getComputedStyle(d).zIndex) >= 80 && d.getClientRects().length).at(-1);
    return m ? m.innerText.replace(/\s+/g, ' ').slice(0, 300) : null;
  });
try {
  const p = await openAs(browser, width);
  await tab(p, width, 'units');
  show('rows', await list(p));
  // Base detail.
  await p.getByText('Kiloqram', { exact: true }).first().click(); await wait(p, 600);
  show('detail Kiloqram', await modalText(p));
  await p.locator('div[style*="position: fixed"] button').first().click(); await wait(p, 400);
  show('detail closed', (await modalText(p)) === null);
  // Creates.
  for (const [name, short] of [['Kiloqram', 'k2'], ['kq', 'kq'], ['Ədəd.', 'e'], ['TEST', 't']]) {
    await p.getByRole('button', { name: 'Yeni vahid' }).click(); await wait(p, 500);
    const inputs = p.locator('input[placeholder="məs. Litr"], input[placeholder="məs. l"]');
    await inputs.nth(0).fill(name); await inputs.nth(1).fill(short); await wait(p, 200);
    await p.getByRole('button', { name: 'Əlavə et' }).click(); await wait(p, 700);
    show(`create «${name}»`, { modal: await modalText(p), toasts: await toasts(p), rows: (await list(p)).length });
    if (await modalText(p)) await p.getByRole('button', { name: 'Ləğv et' }).click().catch(() => {});
    await wait(p, 300);
  }
  show('rows after', await list(p));
} finally {
  await browser.close();
}
