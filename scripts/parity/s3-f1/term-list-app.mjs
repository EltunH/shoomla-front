// S3 F1a2 own live run (docs/inventory/drafts/land-term-list-f1a2.md): the land list subtitle, sort finder, detail
// (no sections, row groups), row card, impact dialog (closed with «Geri qayıt», nothing saved) on Şamaxı Bağı («Parsel» /
// «Blok»), the plantings season card (Quba and Şamaxı) and the empty card (yeni@): text + box of each element that
// carries the term. Run before and after the change and diff the two outputs.
// Usage: node scripts/parity/s3-f1/term-list-app.mjs [width] > out/term-list-<tag>-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const say = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
/** Text + box + font of the smallest visible element under `root` whose text starts with `start`. */
const el = (p, start, root = 'body') =>
  p.evaluate(
    ([start, root]) => {
      const all = [...document.querySelectorAll(`${root} *`)].filter(
        (e) => e.offsetParent && e.textContent.replace(/\s+/g, ' ').trim().startsWith(start),
      );
      const e = all.at(-1);
      if (!e) return null;
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      return `${e.textContent.replace(/\s+/g, ' ').trim().slice(0, 150)} | ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize}/${s.lineHeight}`;
    },
    [start, root],
  );
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
const settle = (p, ms = 1200) => p.waitForTimeout(ms);

const p = await openApp(browser, '/orchards', width, 900);
await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
await p.getByText('Şamaxı Bağı', { exact: true }).last().click();
await settle(p);
say('subtitle', await el(p, 'Bağlar,'));
await p.getByRole('button', { name: /^Filtr/ }).first().click();
await settle(p, 800);
say('finder subtitle', await el(p, '— sort seçin'));
say('list overflowX', await overflow(p));

await p.goto('http://localhost:5173/orchards/f2k2');
await settle(p, 1500);
say('detail noSections', await el(p, 'Blok bölgüsü yoxdur ·').then((v) => v ?? el(p, 'Bölgüsüz')));
await p.goto('http://localhost:5173/orchards/f2k4');
await settle(p, 1500);
say('detail rowGroups', await el(p, 'Cərgə qrupları —'));
await p.goto('http://localhost:5173/orchards/f2k2?row=1');
await settle(p, 1500);
say('rowCard tail', await el(p, '— hər', '[data-testid=row-card]'));
say('rowCard noSections', await el(p, 'Blok bölgüsü yoxdur —', '[data-testid=row-card]').then((v) => v ?? el(p, 'Seksiyasız —', '[data-testid=row-card]')));
say('rowCard overflowX', await overflow(p));

await p.goto('http://localhost:5173/orchards/f2k3');
await settle(p, 1500);
await p.getByRole('button', { name: 'Redaktə' }).first().click();
const d = p.getByRole('dialog');
await d.waitFor();
const next = async () => {
  await p.waitForTimeout(500);
  await d.getByRole('button', { name: 'Növbəti' }).click();
  await p.waitForTimeout(700);
};
await next();
await next();
await d.getByRole('checkbox').first().uncheck();
await next();
await p.waitForTimeout(500);
await d.getByRole('button', { name: 'Yadda saxla' }).click();
await p.waitForTimeout(1500);
say('impact section', await el(p, 'Golden —', '[role=dialog]').then((v) => v ?? el(p, 'Fuji —', '[role=dialog]')));
say('impact items', await p.evaluate(() => [...document.querySelectorAll('[role=dialog] li')].filter((li) => /əkmə/.test(li.textContent)).map((li) => {
  const r = li.getBoundingClientRect();
  return `${li.textContent.replace(/\s+/g, ' ').trim().slice(0, 110)} | ${Math.round(r.width)}x${Math.round(r.height)}`;
})));
await p.getByRole('dialog').last().getByRole('button', { name: /^Geri qayıt/ }).click();
await p.waitForTimeout(500);

for (const farm of ['Şamaxı Bağı', 'Quba Bağı']) {
  await p.goto('http://localhost:5173/plantings');
  await settle(p, 1500);
  await p.getByRole('button', { name: /Bağı/ }).first().click();
  await p.getByText(farm, { exact: true }).last().click();
  await settle(p);
  await p.getByRole('button', { name: /^İdarə et/ }).first().click();
  await settle(p);
  const toggles = await p.evaluate(() => [...document.querySelectorAll('button[aria-expanded]')]
    .filter((b) => b.offsetParent && b.textContent.trim().startsWith('▸') && /\d/.test(b.textContent) && !/arxiv/i.test(b.textContent))
    .map((b) => {
      const r = b.getBoundingClientRect();
      return `${b.textContent.replace(/\s+/g, ' ').trim()} | ${Math.round(r.width)}x${Math.round(r.height)}`;
    }));
  say(`${farm} season toggles`, toggles);
  say(`${farm} totals young`, await p.evaluate(() => {
    const e = [...document.querySelectorAll('span')].find((x) => x.offsetParent && /cavan .* \+/.test(x.textContent) && /sərmayə/.test(x.textContent) && x.children.length === 0);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return `${e.textContent.replace(/\s+/g, ' ').trim()} | ${Math.round(r.width)}x${Math.round(r.height)}`;
  }));
  const young = p.locator('button[aria-expanded="false"]').filter({ hasText: /cavan/ }).first();
  if (await young.count()) {
    await young.click();
    await settle(p, 800);
    say(`${farm} harvestAsk`, await el(p, '120 kq yığım var'));
  }
  say(`${farm} overflowX`, await overflow(p));
}
await p.context().close();

const e = await openApp(browser, '/orchards', width, 900, 'yeni@shoomla.az');
await settle(e, 1500);
say('empty text', await el(e, 'Başlamaq üçün'));
say('empty button', await e.evaluate(() => {
  const b = [...document.querySelectorAll('main button')].find((x) => x.offsetParent && /yarat$/.test(x.textContent.trim()));
  if (!b) return null;
  const r = b.getBoundingClientRect();
  return `${b.textContent.trim()} | ${Math.round(r.width)}x${Math.round(r.height)}`;
}));
say('empty overflowX', await overflow(e));
await browser.close();
