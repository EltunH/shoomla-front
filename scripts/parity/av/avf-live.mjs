// AVF live run (gate AV nits G-1, G-3, G-6). Read only on both sides: nothing is saved.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/av/avf-live.mjs <width> [part,...|all]
//   parts: plot (prototype lot card), alot (app lot card), arec (app finance record detail, the other `record` caller),
//          zyf4 (app Ziyan machine options as teskilat@, «Sezon Bağı»), mcard (app Texnika card MTZ-80 «Dəyər»)
import { openFin, openApp, launch, show, wait, step } from './b-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part.split(',').includes(x);
const btn = (p, re) => p.locator('button:visible').filter({ hasText: re });

/** The top card's box and the box of each of its first visible text lines (deepest element with that exact text). */
const lotGeo = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getBoundingClientRect().width > 0;
    const c =
      [...document.querySelectorAll('[role="dialog"]')].filter(vis).at(-1) ??
      [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    if (!c) return ['no card'];
    const f = (r) => `@${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width * 10) / 10}x${Math.round(r.height * 10) / 10}`;
    const out = [`CARD ${f(c.getBoundingClientRect())} pad ${getComputedStyle(c).padding} maxH ${getComputedStyle(c).maxHeight}`];
    const texts = c.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 34);
    for (const text of texts) {
      const el = [...c.querySelectorAll('*')]
        .filter((e) => vis(e) && (e.innerText || '').trim() === text)
        .filter((e) => ![...e.children].some((k) => (k.innerText || '').trim() === text))[0];
      if (el) out.push(`«${text.slice(0, 50)}» ${el.tagName} ${f(el.getBoundingClientRect())} ${getComputedStyle(el).fontSize}/${getComputedStyle(el).fontWeight}`);
    }
    const buttons = [...c.querySelectorAll('button')].filter(vis);
    for (const b of buttons) out.push(`BTN «${(b.innerText.trim() || b.getAttribute('aria-label') || '').slice(0, 30)}» ${f(b.getBoundingClientRect())}`);
    return out;
  });

const browser = await launch();
const app = (tag, path, fn, email) =>
  step(tag, async () => {
    const p = await openApp(browser, path, width, 900, email);
    await wait(p, 1200);
    try {
      await fn(p);
    } finally {
      await p.context().close();
    }
  });
try {
  if (on('plot'))
    await step('PLOT', async () => {
      const p = await openFin(browser, width, { tab: 'Saxlama lotları' });
      try {
        await p.locator('tbody tr', { hasText: 'LT-' }).first().click();
        await wait(p, 800);
        for (const line of await lotGeo(p)) show('PLOT', line);
      } finally {
        await p.context().close();
      }
    });

  if (on('alot'))
    await app('ALOT', '/finance?tab=storage-lots', async (p) => {
      await p.getByRole('button', { name: /LT-00\d — lot kartını aç/ }).first().click();
      await wait(p, 1200);
      for (const line of await lotGeo(p)) show('ALOT', line);
    });

  if (on('arec'))
    await app('AREC', '/finance?tab=opex', async (p) => {
      await p.locator('tbody tr').first().click();
      await wait(p, 1200);
      show('AREC', (await lotGeo(p)).slice(0, 3));
    });

  if (on('zyf4'))
    await app(
      'ZYF4',
      '/finance?tab=write-offs',
      async (p) => {
        await btn(p, /^Yeni$/).first().click();
        await wait(p, 900);
        const d = p.locator('[role="dialog"]').last();
        const cat = d.locator('select').filter({ has: p.locator('option', { hasText: 'Texnika' }) }).first();
        await cat.selectOption({ label: 'Texnika' });
        await wait(p, 1200);
        const mach = d.locator('select').filter({ has: p.locator('option', { hasText: /maşın seçin/ }) }).first();
        show('ZYF4 options', await mach.evaluate((s) => [...s.options].map((o) => o.text)));
      },
      'teskilat@shoomla.az',
    );

  // G-6: Sahib «Elçin Şəfa» also on the Quba staff with the cash grant (emp-f1-2 renamed in this tab's mock only).
  if (on('payer'))
    await app('PAYER', '/finance?tab=storage-lots', async (p) => {
      show('PAYER renamed', await p.evaluate(async () => {
        const names = performance.getEntriesByType('resource').map((e) => e.name);
        const mod = await import(names.find((n) => n.includes('/src/mocks/fieldWork.ts')) ?? '/src/mocks/fieldWork.ts');
        const staff = mod.EMPLOYEES.find((x) => x.id === 'emp-f1-2');
        staff.name = 'Elçin';
        staff.surname = 'Şəfa';
        return `${staff.id} ${staff.name} ${staff.surname} payOut=${staff.canPayOut}`;
      }));
      await btn(p, /^Yeni lot$/).first().click();
      await wait(p, 900);
      const d = p.locator('[role="dialog"]').last();
      await d.getByRole('button', { name: /^Alış/ }).first().click();
      await wait(p, 1500);
      const od = d.getByRole('combobox', { name: /^Ödəyən/ });
      show('PAYER value', await od.inputValue());
      await od.click();
      await wait(p, 600);
      show('PAYER options', await p.getByRole('option').allInnerTexts());
    });

  if (on('mcard'))
    await app('MCARD', '/machinery', async (p) => {
      await p.getByRole('button', { name: /^MTZ-80/ }).first().click();
      await wait(p, 1200);
      const d = p.getByRole('region', { name: 'MTZ-80' });
      await d.getByRole('tab', { name: 'Dəyər' }).click();
      await wait(p, 600);
      show('MCARD value', (await d.getByRole('tabpanel').innerText()).split('\n').filter(Boolean).slice(0, 14));
    });
} finally {
  await browser.close();
}
