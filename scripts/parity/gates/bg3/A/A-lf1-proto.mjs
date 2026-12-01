// Gate BG3 round 1, checker A: LF1 toggle on the prototype (owner data). Row look + hover, l2 click, empty orchard
// «Test», «Bütün bağlar», a view role's click. P:489-495, P:8840-8843, P:7579-7585.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg3/A/A-lf1-proto.mjs [width]
import { openAs, nav, farm, toasts, show, wait, LOGINS } from '../../../s3-lf/lf-lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const LAND = 'Bağlar & Torpaq';
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const row = (p) => p.evaluate(() => {
  const label = [...document.querySelectorAll('span')].find((s) => s.offsetParent && s.innerText.trim() === 'TERMİNOLOGİYA');
  if (!label) return null;
  const r = label.parentElement.getBoundingClientRect();
  return {
    row: `${Math.round(r.width)}x${Math.round(r.height)} x ${Math.round(r.x)} mb ${getComputedStyle(label.parentElement).marginBottom}`,
    label: `${getComputedStyle(label).fontSize} ${getComputedStyle(label).fontWeight} ${getComputedStyle(label).color} ls ${getComputedStyle(label).letterSpacing}`,
    buttons: [...label.parentElement.querySelectorAll('button')].map((b) => {
      const c = getComputedStyle(b), q = b.getBoundingClientRect(), i = b.querySelector('svg,i');
      return `${b.innerText.trim()} | ${Math.round(q.width)}x${Math.round(q.height)} | ${c.fontSize} ${c.fontWeight} ${c.color} | pad ${c.padding} | filter ${c.filter} | icon ${i ? `${Math.round(i.getBoundingClientRect().width)} ${getComputedStyle(i).color}` : '-'}`;
    }),
  };
});
const btn = (p, i) => p.locator('span', { hasText: /^TERMİNOLOGİYA$/ }).locator('..').locator('button').nth(i);

const browser = await launch();
try {
  const p = await openAs(browser, width);
  await nav(p, width, LAND);
  await step('P-0', async () => {
    show('P-0 row', await row(p));
    await btn(p, 0).hover(); await wait(p, 250);
    show('P-0 hover l2', (await row(p))?.buttons[0]);
    show('P-0 scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
  });
  await step('P-1', async () => {
    await btn(p, 0).click(); await wait(p, 300);
    show('P-1 toasts', await toasts(p));
    show('P-1 row', (await row(p))?.buttons.map((b) => b.split(' | ')[0]));
  });
  for (const f of ['Test', 'Bütün bağlar']) {
    await step(`P-F ${f}`, async () => { await farm(p, width, f); show(`P-F ${f}`, await row(p)); });
  }
  await p.context().close();

  await step('P-R baxis', async () => {
    const r = await openAs(browser, width, LOGINS.qaBaxis);
    await nav(r, width, LAND);
    show('P-R baxis row', (await row(r))?.buttons.map((b) => b.split(' | ')[0]));
    await btn(r, 0).click(); await wait(r, 300);
    show('P-R baxis toasts', await toasts(r));
    show('P-R baxis after', (await row(r))?.buttons.map((b) => b.split(' | ')[0]));
    await r.context().close();
  });
} finally {
  await browser.close();
}
