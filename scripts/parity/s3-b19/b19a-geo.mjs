// S3 B19a own live run (draft docs/inventory/drafts/fieldwork-detail-authors-b19a.md): the entry detail «KİM» cells,
// their texts and geometry (grid columns, each cell's box, k / v / sub font and colour), on the prototype with the owner
// data or on the app (MSW). Read-only: never saves.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b19/b19a-geo.mjs proto <width> <sahib|operator|aqronom|baxis> <Sİ-n,...>
//        node scripts/parity/s3-b19/b19a-geo.mjs app <width> <email> <Sİ-n,...>
import { chromium, openFin, show } from '../fin-a/lib.mjs';
import { protoNav } from '../a3-pl/gate/h.mjs';
import { openApp } from '../proto.mjs';

const [target, widthArg, who, docsArg] = process.argv.slice(2);
const width = Number(widthArg ?? 1280);
const docs = (docsArg ?? '').split(',').filter(Boolean);
const PROTO_EMAIL = {
  sahib: 'sahib@agroshefa.az',
  operator: 'resad@agroshefa.az',
  aqronom: 'aqronom@agroshefa.az',
  baxis: 'qa-baxis@qa.az',
};
const HEAD = 'KİM — tapşırıq · məsuliyyət · icra · ödəniş';

const measure = (head) =>
  // eslint-disable-next-line no-undef
  [...document.querySelectorAll('div, p')]
    .filter((el) => el.offsetParent && el.innerText.trim() === head)
    .map((el) => {
      const grid = el.nextElementSibling;
      const g = grid.getBoundingClientRect();
      const px = (n) => Math.round(n * 10) / 10;
      const font = (s) => {
        // eslint-disable-next-line no-undef
        const c = getComputedStyle(s);
        return `${c.fontSize}/${c.fontWeight} ${c.color}`;
      };
      return {
        headFont: font(el),
        gridWidth: px(g.width),
        columns: getComputedStyle(grid).gridTemplateColumns, // eslint-disable-line no-undef
        cells: [...grid.children].map((cell) => {
          const r = cell.getBoundingClientRect();
          const parts = [...cell.children];
          return {
            text: parts.map((s) => s.innerText.trim().replace(/\n+/g, ' / ')).join(' | '),
            box: `x${px(r.left - g.left)} y${px(r.top - g.top)} w${px(r.width)} h${px(r.height)}`,
            fonts: parts.slice(0, 3).map(font),
          };
        }),
        // eslint-disable-next-line no-undef
        pageScroll: document.documentElement.scrollWidth > window.innerWidth,
      };
    })[0] ?? null;

const browser = await chromium.launch();
if (target === 'proto') {
  const p = await openFin(browser, width, { email: PROTO_EMAIL[who], noNav: true });
  await protoNav(p, width, 'Sahə işləri');
  try {
    await p.locator('header button, button').filter({ hasText: /Quba Bağı|Bütün bağlar|QA-SEZON/ }).first().click({ timeout: 2000 });
    await p.waitForTimeout(300);
    const all = p.getByText('Bütün bağlar', { exact: true });
    if (await all.count()) { await all.last().click(); await p.waitForTimeout(700); }
    else await p.keyboard.press('Escape');
  } catch { /* no switcher */ }
  await p.getByRole('button', { name: 'Təmizlə' }).first().click().catch(() => {});
  await p.waitForTimeout(400);
  const q = p.locator('input[placeholder="axtar: sənəd №, iş, kvartal, briqada…"]');
  for (const doc of docs) {
    await q.fill(doc);
    await p.waitForTimeout(350);
    const r = p.locator('tr, article', { hasText: doc }).first();
    if (!(await r.count())) { show(doc, 'row not in journal'); continue; }
    await r.locator('button[title="Ətraflı bax"]').first().click();
    await p.waitForTimeout(450);
    show(doc, await p.evaluate(measure, HEAD));
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
    await p.waitForTimeout(250);
  }
} else {
  const p = await openApp(browser, '/field-work', width, 900, who);
  await p.goto('http://localhost:5173/field-work');
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  const clear = p.getByRole('button', { name: 'Təmizlə' });
  if (await clear.count()) { await clear.first().click(); await p.waitForTimeout(1000); }
  for (const doc of docs) {
    const open = p.getByRole('button', { name: `${doc} — ətraflı bax`, exact: true });
    if (!(await open.count())) { show(doc, 'row not in journal'); continue; }
    await open.first().click();
    await p.waitForTimeout(700);
    show(doc, await p.evaluate(measure, HEAD));
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
    await p.waitForTimeout(300);
  }
}
await browser.close();
