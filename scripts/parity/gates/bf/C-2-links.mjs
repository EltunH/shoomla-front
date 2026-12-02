// Gate BF round 1, checker C: every «Sahə», «Torpaq», «Anbar», «Texnika», «Suvarma» alert row of one login, clicked
// from a fresh mount of /alerts; prints where it lands (path, selected tab, pressed chips, dialog, headings, a refusal
// text) so the right screen AND record can be judged. Usage:
// node scripts/parity/gates/bf/C-2-links.mjs <email> [farm name] [width] [category regex] > <scratch>/C-2-<who>.txt
import { go, open, pickFarm, show, wait, overflow } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const email = process.argv[2] ?? 'sahib@shoomla.az';
const farm = process.argv[3] && process.argv[3] !== '-' ? process.argv[3] : null;
const width = Number(process.argv[4] ?? 1280);
const only = process.argv[5] ? new RegExp(process.argv[5]) : /./;
const clean = (t) => String(t ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const browser = await launch();
try {
  const { page: p, log } = await open(browser, { email, width });
  if (farm) await pickFarm(p, farm);
  await go(p, '/alerts');
  await wait(p, 900);
  const chipList = await p.locator('main [role="group"] button').evaluateAll((l) => l.map((b) => b.innerText.trim()));
  show('chips', chipList);
  show('head', clean(await p.locator('main').innerText()).slice(0, 160));
  show('overflow', await overflow(p));
  const landed = async () =>
    p.evaluate(() => {
      const c = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
      const dlg = [...document.querySelectorAll('[role="dialog"]')].pop();
      const main = document.querySelector('main');
      return {
        path: location.pathname + location.search,
        h1: c(main?.querySelector('h1')?.innerText),
        tabs: [...document.querySelectorAll('[role="tab"][aria-selected="true"]')].map((t) => c(t.innerText)),
        pressed: [...(main?.querySelectorAll('[aria-pressed="true"]') ?? [])].map((t) => c(t.innerText)).slice(0, 6),
        h2: [...(main?.querySelectorAll('h2, h3') ?? [])].map((t) => c(t.innerText)).filter(Boolean).slice(0, 4),
        dialog: dlg ? c(dlg.innerText).slice(0, 90) : null,
        inputs: [...(main?.querySelectorAll('input') ?? [])].filter((i) => i.value && i.type !== 'checkbox').map((i) => `${i.getAttribute('aria-label') ?? i.type}=${i.value}`).slice(0, 4),
        refusal: /icazə|giriş yoxdur|tapılmadı|səhv|xəta/i.test(main?.innerText ?? '') ? c((main?.innerText ?? '').match(/[^\n]*(icazə|giriş yoxdur|tapılmadı|səhv|xəta)[^\n]*/i)?.[0]).slice(0, 100) : null,
      };
    });
  for (const cat of ['Sahə', 'Torpaq', 'Anbar', 'Texnika', 'Suvarma']) {
    if (!only.test(cat)) continue;
    const pick = async () => {
      await go(p, '/');
      await go(p, '/alerts');
      const chip = p.getByRole('button', { name: new RegExp(`^${cat} · `) });
      if (!(await chip.count())) return false;
      await chip.click();
      await wait(p, 600);
      return true;
    };
    if (!(await pick())) {
      show(`${cat}`, 'no chip');
      continue;
    }
    const count = await p.locator('main ul[aria-label="Siqnallar"] > li').count();
    show(`${cat} rows`, count);
    for (let i = 0; i < Math.min(count, 22); i += 1) {
      if (i > 0) await pick();
      const li = p.locator('main ul[aria-label="Siqnallar"] > li').nth(i);
      const spans = await li.locator('button span').allInnerTexts();
      await li.locator('button').first().click();
      await wait(p, 1100);
      show(`${cat} ${i + 1} «${clean(spans[0])}» | ${clean(spans[1]).slice(0, 110)}`, await landed());
    }
  }
  show('v1>=400', log.bad);
  show('console errors', log.errors.slice(0, 5));
  await p.context().close();
} finally {
  await browser.close();
}
