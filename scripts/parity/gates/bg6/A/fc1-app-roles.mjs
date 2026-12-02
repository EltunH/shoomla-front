// Gate BG6 checker A: app «TARİXİ DÜZƏLT» by role and kind (FC1 D-2, D-15, D-16, D-18; B-17 .. B-21) and the phone
// box (390). Roles: sahib, muhasib (box + save), baxis, menecer, operator, aqronom (no box / no Maliyyə), «Bütün bağlar»
// (sahib's switcher and teskilat@). Kinds: wage MS-021, sale GS-001, a salary row, void, purchase.
// Usage: node scripts/parity/gates/bg6/A/fc1-app-roles.mjs > <scratch>/A-fc1-app-roles-1280.txt
import { box, dialog, flush, go, open, overflow, pickFarm, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { dateBoxStyles } from './h.mjs';

const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const toastTexts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
const search = async (p, text) => {
  await p.locator('main input[placeholder^="axtar"]').first().fill(text, { timeout: 8000 });
  await wait(p, 900);
};
const openRecord = async (p, docNo) => {
  await search(p, docNo);
  await p.getByRole('button', { name: `${docNo} — ətraflı bax` }).first().click();
  await wait(p, 900);
};
const closeDialog = async (p) => {
  await dialog(p).getByRole('button', { name: 'Bağla' }).last().click();
  await wait(p, 500);
};
const brief = (b) => (b.box ? { box: b.box, input: b.input?.match(/value=\S+ disabled=\S+/)?.[0] } : { box: null, noEdit: b.noEdit?.text?.slice(0, 40) ?? null });

const browser = await launch();
try {
  const who3 = process.argv[2] ? process.argv[2].split(',') : ['sahib', 'muhasib', 'baxis', 'menecer', 'operator', 'aqronom', 'teskilat'];
  for (const who of who3.filter((x) => x !== 'phone')) {
    const { page: p, context, log } = await open(browser, { email: `${who}@shoomla.az`, path: '/finance?tab=opex' });
    await wait(p, 900);
    await step(`${who}`, async () => {
      show(`${who} url after sign-in`, p.url());
      await go(p, '/finance?tab=opex');
      show(`${who} url`, p.url());
      show(`${who} nav Maliyyə`, await p.getByRole('link', { name: 'Maliyyə' }).count());
      const can = await p.locator('main input[placeholder^="axtar"]').count();
      if (!can) {
        show(`${who} main`, (await p.locator('main').innerText()).replace(/\n+/g, ' | ').slice(0, 200));
        return;
      }
      const first = p.getByRole('button', { name: /^MS-\d+ — ətraflı bax/ }).first();
      const name = await first.getAttribute('aria-label').catch(() => null);
      show(`${who} first row`, name ?? (await first.innerText()));
      if (who === 'teskilat') {
        await first.click();
        await wait(p, 900);
        show('B-21 teskilat first record', brief(await dateBoxStyles(p)));
        await closeDialog(p);
        return;
      }
      const doc = who === 'baxis' || who === 'menecer' ? name.split(' ')[0] : 'MS-002';
      await openRecord(p, doc);
      await wait(p, 600);
      show(`${who} ${doc}`, { title: (await dialog(p).innerText()).split('\n')[0], ...brief(await dateBoxStyles(p)) });
      if (who === 'muhasib') {
        await dialog(p).locator('input[type=date]').fill('2026-09-12');
        await wait(p, 200);
        await dialog(p).getByRole('button', { name: 'Tarixi saxla' }).click();
        await wait(p, 1300);
        show('B-19 muhasib toasts', await toastTexts(p));
        show('B-19 muhasib date line', (await dialog(p).innerText()).split('\n').filter((x) => /^\d{2}\.\d{2}\.\d{4}/.test(x)).slice(0, 1));
      }
      await closeDialog(p);
      if (who !== 'sahib') return;
      for (const doc of ['MS-021']) {
        await openRecord(p, doc);
        show(`B-18 ${doc}`, { title: (await dialog(p).innerText()).split('\n')[0], dialog: await box(dialog(p)), ...brief(await dateBoxStyles(p)) });
        await closeDialog(p);
      }
      await search(p, 'maaş');
      const sal = p.getByRole('button', { name: /^MS-\d+ — ətraflı bax/ }).first();
      if (await sal.count()) {
        await sal.click();
        await wait(p, 900);
        show('B-18 salary row', { title: (await dialog(p).innerText()).split('\n')[0], dialog: await box(dialog(p)), ...brief(await dateBoxStyles(p)) });
        await closeDialog(p);
      } else show('B-18 salary row', 'none found by «maaş»');
      await go(p, '/finance?tab=income');
      await p.getByRole('button', { name: 'GS-001 — ətraflı bax' }).first().click();
      await wait(p, 900);
      show('B-18 GS-001', { title: (await dialog(p).innerText()).split('\n')[0], ...brief(await dateBoxStyles(p)) });
      await closeDialog(p);
      await pickFarm(p, 'Bütün bağlar');
      await go(p, '/finance?tab=opex');
      await openRecord(p, 'MS-002');
      show('B-21 sahib «Bütün bağlar» MS-002', brief(await dateBoxStyles(p)));
      await closeDialog(p);
    });
    flush(who, log);
    await context.close();
  }
  // Phone: the box wraps (prototype 350 card, box 302 × 134).
  const { page: m, context, log } = who3.includes('phone')
    ? await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=opex', width: 390 })
    : { page: null, context: { close: async () => {} }, log: { bad: [], errors: [] } };
  if (m) await wait(m, 900);
  if (m) await step('390', async () => {
    await openRecord(m, 'MS-002');
    show('D-18 390 dialog', await box(dialog(m)));
    show('D-18 390 box at open', await dateBoxStyles(m));
    await dialog(m).locator('input[type=date]').fill('2026-09-20');
    await wait(m, 300);
    show('D-18 390 dirty', await dateBoxStyles(m));
    show('390 overflow', String(await overflow(m)));
  });
  flush('390', log);
  await context.close();
} finally {
  await browser.close();
}
