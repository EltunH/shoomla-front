// Gate term-f2 round 1, edge «free text» (owner Q132 b): Quba (f1) given a long level-2 / level-3 term through a fetch
// wrapper on /farm-settings (nothing saved). On each screen of the group, every element whose own text, placeholder,
// title or aria-label holds the term is measured: past the viewport, clipped (scrollWidth > clientWidth with
// overflow hidden / nowrap), line count. Usage: node scripts/parity/gate-term-f2/long-term.mjs <width> [l2] [l3]
import { APP_URL, chromium } from '../proto.mjs';

const width = Number(process.argv[2] ?? 390);
const L2 = process.argv[3] ?? 'Cənub yamacındakı meyvə sahəsi';
const L3 = process.argv[4] ?? 'Damcı xətti bölməsi';
const browser = await chromium.launch();
const say = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);

async function open(path, ready) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(
    ([l2, l3]) => {
      localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'f1' }, version: 1 }));
      const real = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const url = String(input instanceof Request ? input.url : input);
        const response = await real(input, init);
        if (!url.includes('/farm-settings') || !url.includes('farmId=f1') || !response.ok) return response;
        const body = await response.clone().json();
        return new Response(
          JSON.stringify({ ...body, data: { ...body.data, terminologyL2: l2, terminologyL3: l3 } }),
          { status: response.status, headers: { 'content-type': 'application/json' } },
        );
      };
    },
    [L2, L3],
  );
  const page = await context.newPage();
  await page.goto(APP_URL + path);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await ready(page).waitFor({ timeout: 20_000 });
  await page.waitForLoadState('networkidle');
  return page;
}
const settle = (page) =>
  page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished))).catch(() => {});

/** Elements holding the term (own text nodes or attributes): box, lines, clipped, past the viewport. */
const scan = (page, root = 'body') =>
  page.evaluate(
    ([l2, l3, root]) => {
      const words = [l2, l2.toLocaleLowerCase('az'), l2.toLocaleUpperCase('az'), l3, l3.toLocaleLowerCase('az')];
      const has = (s) => !!s && words.some((w) => s.includes(w));
      const out = [];
      const scope = document.querySelector(root) ?? document.body;
      for (const e of scope.querySelectorAll('*')) {
        if (!e.getClientRects().length) continue;
        const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('');
        const attr = ['placeholder', 'title', 'aria-label'].map((a) => e.getAttribute(a)).find(has);
        if (!has(own) && !attr) continue;
        const r = e.getBoundingClientRect();
        const cs = getComputedStyle(e);
        const range = document.createRange();
        range.selectNodeContents(e);
        const lines = new Set([...range.getClientRects()].filter((x) => x.width).map((x) => Math.round(x.top))).size;
        // Clipped: the box is narrower than its content and the content is cut (nowrap / hidden / ellipsis).
        const clipped = e.scrollWidth > e.clientWidth + 1 && (cs.overflowX !== 'visible' || cs.textOverflow === 'ellipsis');
        // The element sticks out of its nearest clipping ancestor (dialog, card) or the viewport.
        let clipAnc = e.parentElement;
        while (clipAnc && getComputedStyle(clipAnc).overflowX === 'visible') clipAnc = clipAnc.parentElement;
        const ar = clipAnc ? clipAnc.getBoundingClientRect() : { left: 0, right: innerWidth };
        const outBy = Math.max(Math.round(r.right - Math.min(innerWidth, ar.right)), Math.round(Math.max(0, ar.left) - r.left));
        const text = (own.trim() || attr || '').replace(/\s+/g, ' ').slice(0, 110);
        out.push(`${e.tagName.toLowerCase()} «${text}» ${Math.round(r.width)}x${Math.round(r.height)} lines ${lines}${cs.whiteSpace === 'nowrap' ? ' nowrap' : ''}${clipped ? ' CLIPPED' : ''}${outBy > 1 ? ` OUT ${outBy}px` : ''}`);
      }
      return { pageOverflow: document.documentElement.scrollWidth > innerWidth, items: out };
    },
    [L2, L3, root],
  );
const report = async (page, tag, root) => {
  await settle(page);
  const { pageOverflow, items } = await scan(page, root);
  say(`${tag} page overflow`, pageOverflow);
  for (const item of items.filter((x) => /CLIPPED|OUT/.test(x))) say(`${tag} PROBLEM`, item);
  say(`${tag} items`, items.length);
  say(`${tag} all`, items);
};

// F2a list + panel (+ F2b drawer from the panel button).
let page = await open('/plantings?parcel=f1k1', (p) => p.getByRole('heading', { level: 2 }).first());
await report(page, 'F2a plantings f1k1 panel');
await page.goto(`${APP_URL}/plantings`);
await page.getByRole('heading', { level: 2 }).first().waitFor();
await page.waitForLoadState('networkidle');
await report(page, 'F2a plantings list');
await page.getByRole('button', { name: 'Yeni əkmə' }).click();
const drawer = page.getByRole('dialog').first();
await drawer.waitFor();
await page.waitForLoadState('networkidle');
await report(page, 'F2b planting drawer', '[role=dialog]');
await page.context().close();

// F2c plan drawer.
page = await open('/field-work', (p) => p.getByRole('button', { name: 'Yeni iş qeydi' }));
await page.getByRole('button', { name: 'Yeni iş qeydi' }).click();
await page.getByRole('dialog').first().waitFor();
await page.waitForLoadState('networkidle');
await report(page, 'F2c plan drawer', '[role=dialog]');
await page.context().close();

// F2e parcel detail row card (row share cell 132 px).
page = await open('/orchards/f1k1?row=1', (p) => p.getByTestId('row-material').first());
await report(page, 'F2e row card', '[data-testid=row-card]');
await page.context().close();

// F2f expense drawer, group hint and add-line button.
page = await open('/finance?tab=opex', (p) => p.getByRole('button', { name: 'Yeni məsrəf' }));
await page.getByRole('button', { name: 'Yeni məsrəf' }).click();
const exp = page.getByRole('dialog', { name: 'Yeni məsrəf' });
await exp.waitFor();
await exp.getByRole('button', { name: /üzrə bölgü$/ }).click();
await page.waitForLoadState('networkidle');
const line = exp.getByRole('combobox', { name: /— sətir 1$/ }).first();
await line.click();
const options = line.locator('xpath=..').getByRole('option');
await options.first().waitFor();
await report(page, 'F2f expense drawer (options open)', '[role=dialog]');
await options.filter({ hasText: /: hamısı \(\d+\)$/ }).first().click();
await report(page, 'F2f expense drawer (group picked)', '[role=dialog]');
await page.context().close();

// F2g Maya card and explain.
page = await open('/finance?tab=cost-price', (p) => p.getByRole('heading', { name: 'Maya dəyəri — canlı, sezon üzrə' }));
await report(page, 'F2g maya');
await page.context().close();

await browser.close();
