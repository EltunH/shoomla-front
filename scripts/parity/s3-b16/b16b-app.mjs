// S3 B16b own live run (docs/inventory/drafts/land-row-detail-b16b.md): the app row card «Cərgə N» (MSW mock data):
// place, breadcrumb, stats, section tiles, split, the tile prompt into the drawer, Back, a view role.
// Read-only: never saves. Usage: node scripts/parity/s3-b16/b16b-app.mjs [width]
import { writeFileSync } from 'node:fs';
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const log = [];
const say = (t, v) => log.push(`${t}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

const card = (p) =>
  p.evaluate(() => {
    const c = document.querySelector('[data-testid="row-card"]');
    if (!c) return null;
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    const st = (el) => {
      const s = getComputedStyle(el);
      return `${s.fontSize}/${s.fontWeight} ${s.color}`;
    };
    const rows = document.querySelector('[data-testid="row-line"]')?.closest('section');
    const attr = document.querySelector('main section');
    const cs = getComputedStyle(c);
    const grid = c.querySelector('[data-testid="row-sections"]');
    return {
      card: `${box(c)} pad ${cs.padding} radius ${cs.borderRadius} border ${cs.borderColor}`,
      attrCard: attr ? box(attr) : null,
      rowsCard: rows ? box(rows) : null,
      title: `${c.querySelector('h2').innerText} ${st(c.querySelector('h2'))}`,
      stats: [...c.querySelectorAll('dd')].map((d) => `${d.innerText.replace(/\n/g, ' / ')} ${st(d)}`),
      captions: [...c.querySelectorAll('p')].map((x) => `${x.innerText} ${st(x)}`),
      grid: grid ? `${getComputedStyle(grid).gridTemplateColumns}` : 'none',
      tiles: [...c.querySelectorAll('[data-testid="row-section"]')].map((x) => {
        const s = getComputedStyle(x);
        return `${x.innerText.replace(/\n/g, ' | ')} · bg ${s.backgroundColor} pad ${s.padding}`;
      }),
      prompts: [...c.querySelectorAll('[data-testid="row-section"] button, [data-testid="row-section"] span.text-warning')].map(
        (x) => `${x.tagName} ${x.innerText} ${st(x)} ${getComputedStyle(x).boxShadow}`,
      ),
      split: [...c.querySelectorAll('[data-testid="row-split"]')].map((x) => {
        const s = getComputedStyle(x);
        return `${x.innerText.replace(/\n/g, ' ')} · bg ${s.backgroundColor} radius ${s.borderRadius}`;
      }),
      noSections: [...c.querySelectorAll('span.text-caution-ink')].map((x) => `${x.innerText} ${st(x)}`),
      buttons: c.querySelectorAll('button').length,
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
const crumbs = (p) => p.evaluate(() => document.querySelector('nav[aria-label] ol')?.innerText.replace(/\n/g, ' '));
const settle = async (p) => {
  await p.getByTestId('row-card').waitFor();
  await p.waitForTimeout(700);
};

try {
  const p = await openApp(browser, '/orchards/f1k1?row=1', width, 900);
  await settle(p);
  say('f1k1 row 1', await card(p));
  say('crumbs', await crumbs(p));
  await p.locator('[data-testid="row-line"][data-row="10"]').click();
  await p.waitForURL(/row=10/);
  await settle(p);
  say('f1k1 row 10', await card(p));
  say('row 10 pick', await p.locator('[data-row="10"]').evaluate((el) => getComputedStyle(el).backgroundColor));
  await p.goBack();
  await p.waitForURL((u) => !u.search.includes('row=10'));
  await p.waitForTimeout(700);
  say('back url', p.url());
  say('back card', await card(p));
  await p.getByRole('navigation').getByRole('link', { name: '1-ci kvartal' }).click();
  await p.waitForTimeout(700);
  say('crumb click url', p.url());
  say('crumb click card', await card(p));

  await p.goto(p.url().replace(/\/orchards\/.*/, '/orchards/f1k2?row=3'));
  await settle(p);
  say('f1k2 row 3', await card(p));

  const s = await openApp(browser, '/orchards/f4k3?row=1', width, 900, 'sezon@shoomla.az');
  await settle(s);
  say('f4k3 row 1', await card(s));
  await s.goto(s.url().replace('row=1', 'row=7'));
  await settle(s);
  say('f4k3 row 7', await card(s));
  await s.getByTestId('row-card').getByRole('button', { name: 'boş — əkmə qeyd et' }).first().click();
  const drawer = s.getByRole('dialog');
  await drawer.waitFor();
  await s.waitForTimeout(600);
  say(
    'tile prompt drawer',
    await drawer.evaluate((d) =>
      [...d.querySelectorAll('select, input')]
        .filter((x) => x.offsetParent)
        .slice(0, 6)
        .map((x) => `${x.getAttribute('aria-label') ?? x.id}=${x.tagName === 'SELECT' ? x.selectedOptions[0]?.text : x.value}`),
    ),
  );

  const v = await openApp(browser, '/orchards/f4k3?row=1', width, 900, 'sezonbaxis@shoomla.az');
  await settle(v);
  say('viewer f4k3 row 1', await card(v));
} catch (error) {
  say('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  const out = new URL(`./out/b16b-app-${width}.txt`, import.meta.url);
  writeFileSync(out, `${log.join('\n')}\n`);
  console.log(log.join('\n'));
}
