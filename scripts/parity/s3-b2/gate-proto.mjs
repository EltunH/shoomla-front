// S3 B2 gate (round 1), prototype side with the owner's data: roles that reach Maliyyə › Kassa and their salary rows,
// «Bütün bağlar», «Təsdiqlə» hover / double click / Escape / outside click, the ÖD strip under search (a match, no
// match), the movement detail of a void targeted receipt and Escape / outside click on it.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b2/gate-proto.mjs [width] [part: roles|salary|strip|detail|all]
import { chromium, openFin, finFarm, modal, show, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();
const salRows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main div')]
      .filter((d) => getComputedStyle(d).backgroundColor === 'rgb(255, 251, 235)' && /maaşları ·/.test(d.innerText) && d.querySelector('button'))
      .map((d) => d.innerText.replace(/\s*\n+\s*/g, ' | ')),
  );
const kbToday = (p) => p.evaluate(() => {
  const el = [...document.querySelectorAll('main div')].find((d) => /^Bu gün\n/.test(d.innerText) && /verəcəyik \d+/.test(d.innerText) && d.innerText.length < 80);
  return el ? el.innerText.replace(/\n/g, ' | ') : null;
});
const strip = (p) => p.evaluate(() => {
  const el = [...document.querySelectorAll('main span')].find((e) => /^Cəmi (alınan|verilən):/.test(e.innerText.trim()));
  return el ? el.innerText.trim() : null;
});

if (part === 'roles' || part === 'all') {
  for (const [who, farm] of [['sahib', 'Quba Bağı'], ['muhasib', 'Quba Bağı'], ['muhasibQa', null], ['operator', null], ['aqronom', null], ['baxis', null]]) {
    const p = await openFin(browser, width, { tab: 'Kassa', farm: farm ?? undefined, email: LOGINS[who] });
    const main = await p.locator('main').innerText().catch(() => '');
    show(`roles ${who}`, { kassa: /Verəcəyik — bu gün/.test(main), card: await kbToday(p), salary: await salRows(p), approve: await p.getByRole('button', { name: 'Təsdiqlə' }).count() });
    if (await p.getByRole('button', { name: 'Təsdiqlə' }).count()) {
      await p.getByRole('button', { name: 'Təsdiqlə' }).first().click(); await p.waitForTimeout(700);
      const m = await modal(p);
      show(`roles ${who} modal`, m && { text: m.text.slice(0, 16), buttons: m.buttons.slice(-3) });
    }
    await p.context().close();
  }
  const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Bütün bağlar' });
  show('all farms card', await kbToday(p));
  show('all farms salary', await salRows(p));
  await p.context().close();
}

if (part === 'salary' || part === 'all') {
  const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
  const approve = p.getByRole('button', { name: 'Təsdiqlə' }).first();
  const css = () => approve.evaluate((b) => { const c = getComputedStyle(b); return { filter: c.filter, cursor: c.cursor, bg: c.backgroundColor }; });
  show('hover before', await css());
  await approve.hover(); await p.waitForTimeout(250);
  show('hover on', await css());
  await approve.dblclick(); await p.waitForTimeout(800);
  const count = () => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /maaşları/.test(e.innerText) && e.getBoundingClientRect().width >= innerWidth - 2).length);
  show('dblclick overlays', await count());
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  show('Escape keeps', await count());
  await p.mouse.click(4, 4); await p.waitForTimeout(300);
  show('outside click keeps', await count());
  const m = await modal(p);
  show('modal head', m && { box: m.box, text: m.text.slice(0, 4), inputs: m.inputs.slice(0, 2) });
  await p.context().close();
}

if (part === 'strip' || part === 'all') {
  const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
  await p.getByText('ÖD — alınan', { exact: true }).first().click(); await p.waitForTimeout(500);
  show('in', await strip(p));
  const search = p.getByPlaceholder('hərəkətlərdə axtar…');
  for (const v of ['ÖD-053', 'zzzz', '']) {
    await search.fill(v); await p.waitForTimeout(700);
    show(`search «${v}»`, { strip: await strip(p), rows: await p.locator('main tr.agri-row').count(), empty: await p.getByText(/Hələ kassa hərəkəti yoxdur/).count() });
  }
  await p.getByText('ÖD — verilən', { exact: true }).first().click(); await p.waitForTimeout(500);
  show('out', await strip(p));
  await p.getByText('Hamısı', { exact: true }).first().click(); await p.waitForTimeout(500);
  show('Hamısı', await strip(p));
  await p.context().close();
  // An orchard without receipts: the QA Mühasib's orchard and «Bütün bağlar» for comparison.
  const b = await openFin(browser, width, { tab: 'Kassa', farm: 'Bütün bağlar' });
  await b.getByText('ÖD — alınan', { exact: true }).first().click(); await b.waitForTimeout(500);
  show('all farms in', await strip(b));
  await b.getByText('ÖD — verilən', { exact: true }).first().click(); await b.waitForTimeout(500);
  show('all farms out', await strip(b));
  await b.context().close();
  for (const who of ['baxis', 'muhasibQa']) {
    const q = await openFin(browser, width, { tab: 'Kassa', email: LOGINS[who] });
    if (await q.getByText('ÖD — alınan', { exact: true }).count()) {
      await q.getByText('ÖD — alınan', { exact: true }).first().click(); await q.waitForTimeout(500);
      show(`${who} in`, { strip: await strip(q), rows: await q.locator('main tr.agri-row').count() });
      await q.getByText('ÖD — verilən', { exact: true }).first().click(); await q.waitForTimeout(500);
      show(`${who} out`, { strip: await strip(q), rows: await q.locator('main tr.agri-row').count() });
    } else show(`${who} chips`, 'none');
    await q.context().close();
  }
}

if (part === 'allmodal' || part === 'all') {
  // «Təsdiqlə» under «Bütün bağlar»: which staff the modal lists, and whether «Təsdiqlə» (save) is ready for Sahib.
  const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Bütün bağlar' });
  await p.getByRole('button', { name: 'Təsdiqlə' }).first().click(); await p.waitForTimeout(800);
  const m = await modal(p);
  show('all farms modal', m && { box: m.box, sub: m.text[1], staff: m.text.filter((t) => / · ödəniş: /.test(t)), footer: m.text.slice(-6), buttons: m.buttons.slice(-2) });
  await p.context().close();
}

if (part === 'detail' || part === 'all') {
  const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
  await p.getByText('ÖD — verilən', { exact: true }).first().click(); await p.waitForTimeout(500);
  await p.getByPlaceholder('hərəkətlərdə axtar…').fill('ÖD-050'); await p.waitForTimeout(700);
  await p.locator('main tr.agri-row').first().click(); await p.waitForTimeout(500);
  const amt = await p.evaluate(() => {
    const el = [...document.querySelectorAll('div.tnum')].find((e) => getComputedStyle(e).fontSize === '20px');
    if (!el) return null;
    const c = getComputedStyle(el);
    return `${el.innerText} ${c.fontSize}/${c.fontWeight} ${c.color} ${c.textDecorationLine}`;
  });
  const m = await modal(p);
  show('void targeted detail', { amt, box: m?.box, text: m?.text });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  show('detail after Escape', Boolean(await modal(p)));
  await p.mouse.click(4, 4); await p.waitForTimeout(300);
  show('detail after outside click', Boolean(await modal(p)));
  await p.context().close();
}
await browser.close();
