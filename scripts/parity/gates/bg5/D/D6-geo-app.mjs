// Gate BG5 round 1, checker D: geometry and overflow (T-25, S7-16, BW3b boxes): the receipt form gonder with deposit +
// «Qəbul edən», the count card, the receipt detail, the sale «Qayıtmır» line; then teskilat@ on «Bütün bağlar».
// Usage: node scripts/parity/gates/bg5/D/D6-geo-app.mjs [width] > <scratchpad>/D6-<width>.txt
import { box, flush, go, open, overflow, pickFarm, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 390);
const browser = await launch();
const toastsNow = (page) =>
  page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
const scrollers = (page) =>
  page.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    return d ? [d, ...d.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible').map((e) => `${e.tagName} ${e.scrollWidth}/${e.clientWidth}`) : [];
  });
try {
  const { page, context, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width });
  await pickFarm(page, 'Quba Bağı');
  await page.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(page, 1500);
  const f = page.getByRole('dialog', { name: 'Tara qəbzi' });
  try {
    await page.getByRole('button', { name: 'Yeni tara qəbzi' }).first().click();
    await f.getByRole('combobox', { name: 'Qəbz növü' }).waitFor();
    await wait(page, 1000);
    await f.getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await f.getByRole('combobox', { name: /^Hara\b/ }).click();
    await wait(page, 300);
    await page.getByRole('option', { name: 'Bakı Marketləri ASC', exact: true }).first().click();
    await wait(page, 800);
    await f.getByRole('spinbutton', { name: /^Depozit/ }).fill('20');
    await wait(page, 900);
    show('receipt dialog', await box(f));
    show('deposit input', await box(f.getByRole('spinbutton', { name: /^Depozit/ })));
    show('person input', await box(f.getByRole('combobox', { name: /^Qəbul edən/ })));
    show('hint', await f.locator('p', { hasText: 'Depozit kassaya düşür' }).evaluate((p) => { const r = p.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${getComputedStyle(p).fontSize} ${getComputedStyle(p).color}`; }));
    show('receipt overflow', { page: await overflow(page), inner: await scrollers(page) });
    await f.getByRole('button', { name: 'İmtina' }).click();
    await wait(page, 500);
    await page.getByRole('button', { name: 'Sayım' }).click();
    const c = page.getByRole('dialog', { name: 'Tara sayımı' });
    await c.getByTestId('tara-count-system').waitFor();
    await wait(page, 800);
    show('count dialog', await box(c));
    show('count overflow', { page: await overflow(page), inner: await scrollers(page) });
    await c.getByRole('button', { name: 'İmtina' }).click();
    await wait(page, 500);
    await page.locator('main tr', { hasText: 'TA-007' }).first().click().catch(() => page.locator('main li, main article', { hasText: 'TA-007' }).first().click());
    await wait(page, 900);
    show('detail dialog', await box(page.locator('[role=dialog]').last()));
    show('detail overflow', await overflow(page));
    await page.locator('[role=dialog]').last().getByRole('button', { name: 'Bağla' }).last().click();
    await wait(page, 400);
    await go(page, '/finance');
    await page.getByRole('button', { name: 'Yeni gəlir' }).first().click();
    const d = page.getByRole('dialog', { name: 'Yeni gəlir' });
    await d.waitFor();
    await wait(page, 900);
    await d.getByRole('switch').click();
    await wait(page, 900);
    await d.getByRole('button', { name: 'Qayıtmır' }).first().click();
    await d.getByRole('spinbutton', { name: 'Say' }).first().fill('3');
    await wait(page, 1400);
    show('sale tara block', await d.evaluate((x) => {
      const blk = x.querySelector('[role=switch]').parentElement;
      const r = (e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
      return { box: r(blk), lines: [...blk.querySelectorAll('p')].map((p) => `${p.textContent.replace(/[  ]/g, ' ').slice(0, 40)}… | ${r(p)}`), rows: [...blk.querySelectorAll('select')].map((s) => r(s.parentElement)) };
    }));
    show('sale overflow', { page: await overflow(page), inner: await scrollers(page) });
  } catch (e) {
    show('sahib FAILED', String(e).split('\n')[0]);
  }
  flush('sahib', log);
  await context.close();

  const t = await open(browser, { email: 'teskilat@shoomla.az', path: '/materials', width });
  try {
    await pickFarm(t.page, 'Bütün bağlar');
    await t.page.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(t.page, 1500);
    show('teskilat all: main', (await t.page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 400));
    show('teskilat all: buttons', { receipt: await t.page.getByRole('button', { name: 'Yeni tara qəbzi' }).count(), count: await t.page.getByRole('button', { name: 'Sayım' }).count() });
    if (await t.page.getByRole('button', { name: 'Yeni tara qəbzi' }).count()) {
      await t.page.getByRole('button', { name: 'Yeni tara qəbzi' }).first().click();
      await wait(t.page, 1200);
      show('teskilat all: receipt click', { toasts: await toastsNow(t.page), dialogs: await t.page.locator('[role=dialog]').count() });
    }
    show('teskilat all: overflow', await overflow(t.page));
  } catch (e) {
    show('teskilat FAILED', String(e).split('\n')[0]);
  }
  flush('teskilat', t.log);
} finally {
  await browser.close();
}
