// OA2 own live run, prototype side (owner data, Sahib): the dashboard «Verəcək» card and Kassa «Verəcək — kənar» before
// and after a party-less credit tara purchase on two orchards (the write of scripts/parity/ff/ff1-proto.mjs, 3 units on
// Quba Bağı, 5 on Şamaxı Bağı), then «Bütün bağlar»: the «—» rows (one per orchard? P:8317) at 1280 and 390.
// The writes stay in the throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/oa/oa2-proto.mjs > scripts/parity/oa/out/oa2-proto.txt
import { LOGINS, openAs, nav, farm, show, wait } from '../s3-lf/lf-lib.mjs';
import { toasts } from '../s3-au/au-lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { cardText, rowMeasure } from '../ff/ff1-lib.mjs';

const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const lines = (p, re, n) => p.evaluate(({ re, n }) => {
  const t = (document.querySelector('main') ?? document.body).innerText.split('\n').map((x) => x.trim()).filter(Boolean);
  const i = t.findIndex((x) => new RegExp(re).test(x));
  return i < 0 ? null : t.slice(i, i + n);
}, { re, n });
// Every payables row of «Verəcək — kənar» (name, sub, amount, buttons), in order; the list is the parent of the «—» row.
const payRows = () => {
  const root = document.querySelector('main') ?? document.body;
  const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3 || n.classList?.contains('sc-interp')).map((n) => n.textContent).join('').trim();
  const name = [...root.querySelectorAll('div')].find((el) => own(el) === '—' && /₼/.test(el.parentElement?.parentElement?.innerText ?? '') && el.nextElementSibling);
  if (!name) return 'no «—» row';
  return [...name.parentElement.parentElement.parentElement.children].filter((el) => /₼/.test(el.innerText)).map((el) => el.innerText.replace(/\n/g, ' | '));
};
const dash = async (p, width, tag) => {
  await nav(p, width, 'İdarə paneli');
  show(`${tag} dashboard Verəcək`, await lines(p, '^Verəcək$', 8));
  show(`${tag} dashboard Olacaq`, await lines(p, '^Olacaq pul', 3));
};
const kassa = async (p, width, tag) => {
  await nav(p, width, 'Maliyyə');
  await p.locator('main').getByText('Kassa', { exact: true }).first().click({ timeout: 8000 });
  await wait(p, 900);
  show(`${tag} card`, await p.evaluate(cardText, 'Verəcək — kənar'));
  await p.locator('main button, main [role=button], main div', { hasText: /^Verəcək — kənar/ }).first().click();
  await wait(p, 900);
  show(`${tag} rows`, await p.evaluate(payRows));
  show(`${tag} last «—» row`, await p.evaluate(rowMeasure, { name: '—', subRe: 'Təchizatçı' }));
  show(`${tag} overflow`, await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
};
const write = async (p, width, units) => {
  await nav(p, width, 'Materiallar');
  await p.locator('main button', { hasText: /^Tara$/ }).first().click(); await wait(p, 700);
  await p.locator('main button', { hasText: /^Yeni tara qəbzi$/ }).first().click(); await wait(p, 700);
  await p.locator('select:has(option[value="alis"])').last().selectOption('alis'); await wait(p, 400);
  const typeSel = p.locator('select:has(option[value^="tt"])').last();
  const first = await typeSel.evaluate((s) => [...s.options].map((o) => o.value).find((v) => v.startsWith('tt')));
  await typeSel.selectOption(first);
  await p.locator('input[placeholder="ədəd"]').last().fill(String(units)); await wait(p, 300);
  await p.locator('button', { hasText: /^Nisyə \(veriləcək\)$/ }).click(); await wait(p, 300);
  const who = p.locator('input[placeholder="işçi axtar…"]').first();
  await who.click(); await wait(p, 300);
  const picked = await p.getByText(process.env.OA2_WHO ?? 'Elçin Şəfa', { exact: true }).last().click({ timeout: 3000 }).then(() => true, () => false);
  if (!picked) show(`W${units} who options`, await p.evaluate(() => document.body.innerText.split('\n').map((x) => x.trim()).filter(Boolean).slice(-40)));
  show(`W${units} who`, picked);
  await p.locator('button', { hasText: /^Qəbzi yaz$/ }).click(); await wait(p, 900);
  show(`W${units} toasts`, await toasts(p));
  await p.keyboard.press('Escape'); await wait(p, 300);
};

const browser = await launch();
try {
  const p = await openAs(browser, 1280, LOGINS.sahib);
  await step('B0 before', async () => {
    await farm(p, 1280, 'Bütün bağlar');
    await dash(p, 1280, 'B0 all');
    await farm(p, 1280, 'Quba Bağı');
    await dash(p, 1280, 'B0 quba');
  });
  await step('W quba', () => write(p, 1280, 3));
  await step('D1 quba after', () => dash(p, 1280, 'D1 quba'));
  await step('K1 quba', () => kassa(p, 1280, 'K1 quba'));
  await step('W samaxi', async () => {
    await farm(p, 1280, 'Şamaxı Bağı');
    await write(p, 1280, 5);
  });
  await step('K2 samaxi', () => kassa(p, 1280, 'K2 samaxi'));
  await step('A all 1280', async () => {
    await farm(p, 1280, 'Bütün bağlar');
    await dash(p, 1280, 'A all');
    await kassa(p, 1280, 'A all 1280');
  });
  await step('A all 390', async () => {
    await p.setViewportSize({ width: 390, height: 900 });
    await wait(p, 600);
    await dash(p, 390, 'A all 390');
    await kassa(p, 390, 'A all 390');
  });
  await p.context().close();
} finally {
  await browser.close();
}
