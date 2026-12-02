// Gate AU5 round 1, app side: which Anbar row a material hit opens (the open row's name, its group and farm), for an
// IN_FIELD, an UNUSABLE and an IN_STOCK hit on Quba and an IN_STOCK hit under «Bütün bağlar» with the same material on
// two farms; and the Maliyyə Gəlir search box before / after a text (the screen reads `?tab=` from a header hit).
// Usage: node scripts/parity/gates/au5/C-open-row.mjs [width] > <scratch>/C-open-row-<width>.txt
import { go, open, pickFarm, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const input = (p) => p.locator('header input[role="combobox"]');
/** Each open row: its own text (the button), and the card header above it. */
const openRows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main [aria-expanded="true"]')].map((b) => {
      const ids = (b.getAttribute('aria-labelledby') ?? '').split(' ').filter(Boolean);
      const label = ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' | ');
      const card = b.closest('section, [class*="mb-4"]');
      return {
        label: (label || b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 90),
        group: card?.querySelector('h2, h3')?.textContent?.trim() ?? null,
        detail: (b.parentElement?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 160),
      };
    }),
  );
const pick = async (p, q, re) => {
  await input(p).fill(q);
  await p.waitForTimeout(900);
  const option = p.locator('header [role="option"]').filter({ hasText: re }).first();
  const text = clean((await option.innerText()).replace(/\n/g, ' | '));
  await option.click();
  await wait(p, 1500);
  return text;
};

try {
  const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width });
  for (const [q, re] of [['Məftil', /Sahədə/], ['Parsinka', /Yararsız/], ['Parsinka', /Anbarda/]]) {
    await step(`R ${q}`, async () => {
      const text = await pick(p, q, re);
      show(`R «${text}»`, await openRows(p));
    });
  }
  await step('R all farms', async () => {
    await pickFarm(p, 'Bütün bağlar');
    await input(p).fill('Ting');
    await wait(p, 900);
    show('R all «Ting» rows', await p.evaluate(() => [...document.querySelectorAll('header [role="option"]')].map((o) => o.innerText.replace(/\s+/g, ' '))));
    await input(p).fill('Bordo');
    await wait(p, 900);
    show('R all «Bordo» rows', await p.evaluate(() => [...document.querySelectorAll('header [role="option"]')].map((o) => o.innerText.replace(/\s+/g, ' '))));
    const text = await pick(p, 'Bordo', /Anbarda/);
    show(`R all «${text}»`, await openRows(p));
  });
  await step('F finance search', async () => {
    await pickFarm(p, 'Quba Bağı');
    await go(p, '/finance?tab=income');
    const lines = async () => (await p.locator('main').innerText()).split('\n').map(clean).filter((l) => /^GS-\d+/.test(l));
    show('F Gəlir lines before', await lines());
    await p.locator('main input[placeholder*="xtar"]').first().fill('Aaf');
    await wait(p, 1200);
    show('F Gəlir lines «Aaf»', await lines());
  });
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
