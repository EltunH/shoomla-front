// FF1 own live run, prototype side (owner data): Sahib, Kassa «Verəcək — kənar» before and after a party-less credit
// tara purchase of 9 ₼ (the write of scripts/parity/gates/bf/A-bf3-proto.mjs), then the «—» row and the party row
// «Damla Suvarma MMC» measured at 1280 and 390 (scripts/parity/ff/ff1-lib.mjs). The write stays in the throw-away
// browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ff/ff1-proto.mjs > <out outside the repo>
import { LOGINS, openAs, show, wait, step, toasts, mainLines } from '../s3-au/au-lib.mjs';
import { protoNav } from '../a3-pl/gate/h.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { cardText, rowList, rowMeasure } from './ff1-lib.mjs';

const browser = await launch();
const kassa = async (p, width) => {
  await protoNav(p, width, 'Maliyyə');
  await p.locator('main').getByText('Kassa', { exact: true }).first().click({ timeout: 8000 });
  await wait(p, 900);
};
const open = async (p, width, tag) => {
  await kassa(p, width);
  show(`${tag} card`, await p.evaluate(cardText, 'Verəcək — kənar'));
  await p.locator('main button, main [role=button], main div', { hasText: /^Verəcək — kənar/ }).first().click();
  await wait(p, 900);
};
const measure = async (p, tag) => {
  show(`${tag} rows`, await p.evaluate(rowList, 'Damla Suvarma MMC'));
  show(`${tag} «—» row`, await p.evaluate(rowMeasure, { name: '—', subRe: 'Təchizatçı' }));
  show(`${tag} party row Damla`, await p.evaluate(rowMeasure, { name: 'Damla Suvarma MMC' }));
  show(`${tag} section chips`, await p.evaluate(() => {
    const at = [...document.querySelectorAll('main button')].filter((b) => /^(Hamısı|Təchizatçı|Müştəri|İşçi \/ briqada|Məbləğ|Tarix)/.test(b.innerText.trim()));
    return at.map((b) => b.innerText.trim());
  }));
  show(`${tag} overflow`, await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
};
try {
  const p = await openAs(browser, 1280, LOGINS.sahib);
  await step('K0 before', () => open(p, 1280, 'K0'));
  await step('W write', async () => {
    await protoNav(p, 1280, 'Materiallar');
    await p.locator('main button', { hasText: /^Tara$/ }).first().click(); await wait(p, 700);
    await p.locator('main button', { hasText: /^Yeni tara qəbzi$/ }).first().click(); await wait(p, 700);
    await p.locator('select:has(option[value="alis"])').last().selectOption('alis'); await wait(p, 400);
    const typeSel = p.locator('select:has(option[value^="tt"])').last();
    const first = await typeSel.evaluate((s) => [...s.options].map((o) => o.value).find((v) => v.startsWith('tt')));
    await typeSel.selectOption(first);
    await p.locator('input[placeholder="ədəd"]').last().fill('3'); await wait(p, 300);
    await p.locator('button', { hasText: /^Nisyə \(veriləcək\)$/ }).click(); await wait(p, 300);
    const who = p.locator('input[placeholder="işçi axtar…"]').first();
    await who.click(); await wait(p, 300);
    await p.getByText('Elçin Şəfa', { exact: true }).last().click().catch(() => {}); await wait(p, 300);
    await p.locator('button', { hasText: /^Qəbzi yaz$/ }).click(); await wait(p, 900);
    show('W toasts', await toasts(p));
    await p.keyboard.press('Escape'); await wait(p, 300);
  });
  await step('K1 after 1280', async () => {
    await open(p, 1280, 'K1-1280');
    await measure(p, 'K1-1280');
  });
  await step('K1 after 390', async () => {
    await p.setViewportSize({ width: 390, height: 900 });
    await wait(p, 600);
    await open(p, 390, 'K1-390');
    await measure(p, 'K1-390');
    await p.screenshot({ path: process.env.FF1_SHOT_DIR ? `${process.env.FF1_SHOT_DIR}/ff1-proto-390.png` : 'ff1-proto-390.png', fullPage: true }).catch(() => {});
  });
  show('end main lines', (await mainLines(p, 5)).length);
  await p.context().close();
} finally {
  await browser.close();
}
