// BG6 round 2, G-19: the view-only role banner on Maliyyə. Prototype (owner data, Baxış qa-baxis@qa.az, Quba; P:285-286
// markup, P:16791 `roBannerHas`) beside the app: per user and tab the banner box, padding, border, background, radius,
// text size / colour, icon, the gap to the header and to the tab strip, the writers' notice, overflow; baxis@ also
// under «Bütün bağlar» and with a drawer open; Materiallar's banner for the same user as the app reference.
// Usage: SHOOMLA_OWNER_DATA=… node scripts/parity/gates/bg6/r2/banner.mjs <width> > <scratch>/banner-<w>.txt
import { LOGINS, openFin } from '../../../fin-a/lib.mjs';
import { launch } from '../lock.mjs';
import { go, open, pickFarm, show, tr, wait } from '../D/dlib.mjs';

const width = Number(process.argv[2] ?? 1280);
const BANNER = tr('common.readOnlyRole');
const NOTICE = tr('finance.allFarmsNotice');
const PROTO_TEXT = 'Bu modulda rolunuz yalnız baxışdır';
const t0 = Date.now();
// The banner's box: the element holding the text, up to the first ancestor with a border.
const measure = (p, text) =>
  p.evaluate(
    ({ text, notice }) => {
      const span = [...document.querySelectorAll('span, p, div')].find(
        (e) => e.childElementCount === 0 && e.innerText?.trim().startsWith(text) && e.getClientRects().length,
      );
      let box = span;
      while (box && getComputedStyle(box).borderTopWidth === '0px') box = box.parentElement;
      const hasNotice = [...document.querySelectorAll('main *, body *')].some((e) => e.childElementCount === 0 && e.innerText?.trim() === notice);
      if (!box) return { banner: null, notice: hasNotice };
      const r = box.getBoundingClientRect();
      const s = getComputedStyle(box);
      const prev = box.previousElementSibling?.getBoundingClientRect();
      const next = box.nextElementSibling?.getBoundingClientRect();
      const icon = box.querySelector('svg, i');
      return {
        banner: {
          text: span.innerText.trim().slice(0, 90),
          box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
          pad: s.padding,
          border: `${s.borderTopWidth} ${s.borderTopColor}`,
          bg: s.backgroundColor,
          radius: s.borderTopLeftRadius,
          gap: s.gap,
          font: `${getComputedStyle(span).fontSize} ${getComputedStyle(span).color}`,
          icon: icon ? `${Math.round(icon.getBoundingClientRect().width)} ${getComputedStyle(icon).color}` : null,
          above: prev ? Math.round(r.top - prev.bottom) : null,
          below: next ? Math.round(next.top - r.bottom) : null,
        },
        notice: hasNotice,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    },
    { text, notice: NOTICE },
  );
const browser = await launch();
try {
  // Prototype: Baxış on Quba, Gəlir / Məsrəf / Kassa.
  try {
    // No farm pick (the Baxış login's switcher has no «Quba Bağı» button match): its own default orchard.
    const p = await openFin(browser, width, { email: LOGINS.baxis, noNav: true });
    show('P header', await p.evaluate(() => document.body.innerText.replace(/\s*\n+\s*/g, ' | ').slice(0, 260)));
    if (width < 820) {
      await p.locator('button:visible').first().click();
      await p.waitForTimeout(500);
    }
    await p.locator('.agri-nav', { hasText: 'Maliyyə' }).first().click();
    await p.waitForTimeout(1200);
    show('P Maliyyə', await measure(p, PROTO_TEXT));
    await p.context().close();
  } catch (e) {
    show('P FAILED', String(e).split('\n')[0]);
  }
  const users = (process.argv[3] ?? 'baxis,sezonbaxis,menecer,muhasib,sahib').split(',');
  const FARM = { baxis: 'Quba Bağı', sezonbaxis: 'Sezon Bağı', menecer: 'Quba Bağı', muhasib: 'Quba Bağı', sahib: 'Quba Bağı' };
  for (const [email, farm] of users.map((u) => [`${u}@shoomla.az`, FARM[u]])) {
    const { context, page: p } = await open(browser, { email, path: '/finance', width });
    await pickFarm(p, farm);
    for (const tab of ['income', 'opex', 'cash', 'cost-price', 'capex', 'shipments', 'storage-lots', 'write-offs']) {
      await go(p, `/finance?tab=${tab}`);
      await wait(p, 600);
      show(`${email} ${farm} ${tab}`, await measure(p, BANNER));
    }
    if (email.startsWith('baxis')) {
      await go(p, '/finance?tab=income');
      const row = p.locator('main button[aria-label$="— ətraflı bax"], main tbody tr').first();
      if (await row.count()) {
        await row.click();
        await wait(p, 900);
        show(`${email} with a record open`, await measure(p, BANNER));
        await p.keyboard.press('Escape');
        await wait(p, 400);
      }
    }
    // sezonbaxis@ has no «Bütün bağlar» item (first run: menuitemradio timeout).
    if (email.startsWith('baxis') || email.startsWith('sahib')) {
      await pickFarm(p, 'Bütün bağlar');
      await go(p, '/finance?tab=income');
      await wait(p, 700);
      show(`${email} «Bütün bağlar» income`, await measure(p, BANNER));
    }
    await go(p, '/materials');
    await wait(p, 800);
    show(`${email} Materiallar (reference)`, await measure(p, BANNER));
    await context.close();
  }
} finally {
  await browser.close();
  show('script seconds', Math.round((Date.now() - t0) / 1000));
}
