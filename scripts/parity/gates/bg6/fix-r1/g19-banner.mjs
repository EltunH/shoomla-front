// BG6 fix round 1, G-19: the view-only role banner on Maliyyə (P:285-286 markup: padding 9px 12px, 1px #e2e8f0,
// #f8fafc, radius 10, 12.5px #475569, an eye icon; P:16791 `roBannerHas`). Per user and tab: banner box and styles,
// whether it sits above the tab strip, the writers notice, overflow; Materiallar's banner for the same user as reference.
// Usage: node scripts/parity/gates/bg6/fix-r1/g19-banner.mjs <width> > <scratch>/g19-<w>.txt
import { launch } from '../lock.mjs';
import { go, open, pickFarm, show, tr, wait } from '../D/dlib.mjs';

const width = Number(process.argv[2] ?? 1280);
const BANNER = tr('common.readOnlyRole');
const NOTICE = tr('finance.allFarmsNotice');
const t0 = Date.now();
const measure = (p) =>
  p.evaluate(
    ({ banner, notice }) => {
      const find = (text) => [...document.querySelectorAll('main *')].find((e) => e.childElementCount <= 2 && e.innerText?.trim() === text);
      const span = find(banner);
      const box = span?.closest('.rounded-callout') ?? span?.parentElement;
      const tabs = document.querySelector('main [role=tablist]') ?? [...document.querySelectorAll('main button')].find((b) => b.innerText.trim() === 'Gəlir');
      let out = null;
      if (box) {
        const r = box.getBoundingClientRect();
        const s = getComputedStyle(box);
        out = {
          box: `${Math.round(r.width)}x${Math.round(r.height)}`,
          pad: s.padding,
          border: `${s.borderTopWidth} ${s.borderTopColor}`,
          bg: s.backgroundColor,
          radius: s.borderTopLeftRadius,
          font: `${getComputedStyle(span).fontSize} ${getComputedStyle(span).color}`,
          icon: !!box.querySelector('svg'),
          aboveTabs: tabs ? r.bottom <= tabs.getBoundingClientRect().top : 'no tabs',
        };
      }
      return { banner: out, notice: !!find(notice), overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    },
    { banner: BANNER, notice: NOTICE },
  );
const browser = await launch();
try {
  for (const [email, farm] of [
    ['baxis@shoomla.az', 'Quba Bağı'],
    ['sezonbaxis@shoomla.az', 'Sezon Bağı'],
    ['menecer@shoomla.az', 'Quba Bağı'],
    ['muhasib@shoomla.az', 'Quba Bağı'],
    ['sahib@shoomla.az', 'Quba Bağı'],
  ]) {
    const { context, page: p } = await open(browser, { email, path: '/finance', width });
    await pickFarm(p, farm);
    for (const tab of ['income', 'opex', 'cash', 'cost-price', 'capex', 'shipments', 'storage-lots', 'write-offs']) {
      await go(p, `/finance?tab=${tab}`);
      await wait(p, 600);
      show(`${email} ${farm} ${tab}`, await measure(p));
    }
    if (email.startsWith('baxis') || email.startsWith('sahib')) {
      await pickFarm(p, 'Bütün bağlar');
      await go(p, '/finance?tab=income');
      await wait(p, 600);
      show(`${email} «Bütün bağlar» income`, await measure(p));
    }
    await go(p, '/materials');
    await wait(p, 800);
    show(`${email} Materiallar (reference)`, await measure(p));
    await context.close();
  }
} finally {
  await browser.close();
  show('script seconds', Math.round((Date.now() - t0) / 1000));
}
