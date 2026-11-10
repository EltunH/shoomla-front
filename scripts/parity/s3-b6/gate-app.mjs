// S3 B6 gate round 1 (app side, dev server 5173 + MSW; a page load resets the mock DB): «Yeni məsrəf» split lines with
// kvartal groups. Parts: opts (options, hint measured, group sorts, re-pick clears, amount edge set, Tab, Escape /
// outside click) | save (group + sort, farm group, kvartal line with rows; POST body; list row; record detail; Maya
// tab and explain before / after) | mixed (remove / re-pick / same group twice) | late (closed 2025 apple season) |
// fail (preview 500) | dbl (double click save) | farm (drawer farm change) | all («Bütün bağlar») | roles | rewrite
// (POST lines rewritten: a foreign sort, rows on a group, a group of another farm).
// Usage: node scripts/parity/s3-b6/gate-app.mjs [width] [part]
import { chromium, login, show, gate, hits, sent, pickFarm } from '../s3-b5/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'opts';
const browser = await chromium.launch();
const OPEX = '/finance?tab=opex';

const drawerOf = (p) => p.getByRole('dialog', { name: 'Yeni məsrəf' });
const lineBox = (d, n) => d.getByRole('combobox', { name: `Kvartal — sətir ${n}` });
const sortBox = (d, n) => d.getByRole('combobox', { name: `Sort — sətir ${n}` });
const amountBox = (d, n) => d.getByRole('textbox', { name: `Məbləğ — sətir ${n}` });
const rowsBox = (d, n) => d.getByRole('textbox', { name: `Cərgə — sətir ${n}` });
const saveBtn = (d) => d.getByRole('button', { name: 'Məsrəfi qeyd et' });

async function options(p, box) {
  await box.click();
  await p.waitForTimeout(300);
  const items = await p.getByRole('listbox').getByRole('option').allInnerTexts().catch(() => []);
  const empty = items.length ? null : await p.getByRole('listbox').locator('xpath=..').innerText().catch(() => null);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(150);
  return empty ? { items, empty } : items.map((x) => x.trim());
}
async function pick(p, box, text) {
  await box.click();
  await p.waitForTimeout(250);
  await p.getByRole('listbox').getByRole('option', { name: text, exact: true }).click();
  await p.waitForTimeout(500);
}
async function pickStart(p, box, re) {
  await box.click();
  await p.waitForTimeout(250);
  await p.getByRole('listbox').getByRole('option').filter({ hasText: re }).first().click();
  await p.waitForTimeout(500);
}
async function openSplit(p) {
  await p.getByRole('button', { name: /Yeni məsrəf/ }).first().click();
  const d = drawerOf(p);
  await d.waitFor();
  await d.getByRole('button', { name: 'Kvartal üzrə bölgü' }).click();
  await p.waitForTimeout(400);
  return d;
}
async function persons(p, d) {
  for (const label of [/^Tapşırıq verən/, /^Ödəyən/]) {
    const box = d.getByRole('combobox', { name: label });
    if (!(await box.count())) continue;
    await box.click();
    await p.waitForTimeout(250);
    await p.getByRole('listbox').getByRole('option').first().click();
    await p.waitForTimeout(300);
  }
}
const state = async (p, d) => {
  await p.waitForTimeout(900);
  const lines = (await d.innerText()).split('\n').map((x) => x.trim());
  return {
    total: lines.filter((x, i) => lines[i - 1] === 'CƏMİ'),
    notes: lines.filter((x) => /Bütün kvartallara|BAĞLI|Kassada|xətalıdır|yoxdur|Xəta|bölgü/i.test(x)),
    save: (await saveBtn(d).isDisabled()) ? 'disabled' : 'enabled',
  };
};
const mainLines = async (p, re) =>
  (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter((x) => re.test(x));

try {
  if (part === 'opts') {
    const p = await login(browser, { width, path: OPEX });
    const d = await openSplit(p);
    show('O1 options', await options(p, lineBox(d, 1)));
    await pickStart(p, lineBox(d, 1), /^Alma bağı — bütün/);
    const hint = d.getByText(/^Bütün kvartallara aiddir/);
    show('O2 hint measured', await hint.evaluate((e) => {
      const c = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      return { text: e.innerText, fontSize: c.fontSize, color: c.color, w: Math.round(r.width), x: Math.round(r.x) };
    }));
    show('O2 rows input', await rowsBox(d, 1).count());
    show('O3 group sorts', await options(p, sortBox(d, 1)));
    await pick(p, sortBox(d, 1), 'Gala');
    show('O3 sort value', await sortBox(d, 1).inputValue());
    await pickStart(p, lineBox(d, 1), /^Quba Bağı — bütün/);
    show('O4 after another group: sort value', await sortBox(d, 1).inputValue());
    show('O4 farm group sorts', await options(p, sortBox(d, 1)));
    await persons(p, d);
    await amountBox(d, 1).focus();
    await p.keyboard.press('Tab');
    show('E0 Tab without typing', await state(p, d));
    for (const v of ['0', '0.5', '0,5', '0.004', '-5', 'abc', '99999999', '50.5', '50.5']) {
      await amountBox(d, 1).fill(v);
      show(`E1 amount «${v}»`, { value: await amountBox(d, 1).inputValue(), ...(await state(p, d)) });
    }
    show('E2 page scroll', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
    show('E3 Escape → drawer open', await drawerOf(p).count());
    if (!(await drawerOf(p).count())) {
      const e = await openSplit(p);
      await p.mouse.click(5, 450);
      await p.waitForTimeout(400);
      show('E4 outside click → drawer open', await drawerOf(p).count());
      void e;
    }
    await p.context().close();
  }

  if (part === 'save') {
    const p = await login(browser, { width, path: '/finance?tab=cost-price' });
    await p.waitForTimeout(1000);
    const before = await mainLines(p, /./);
    show('M0 Maya kvartal lines before', before.filter((x) => /kvartal/.test(x)));
    await p.getByRole('button', { name: 'Məsrəf', exact: true }).first().click();
    await p.waitForTimeout(1200);
    const d = await openSplit(p);
    await pickStart(p, lineBox(d, 1), /^Alma bağı — bütün/);
    await pick(p, sortBox(d, 1), 'Gala');
    await amountBox(d, 1).fill('1000');
    await d.getByRole('button', { name: /Kvartal əlavə et/ }).click();
    await pickStart(p, lineBox(d, 2), /^Quba Bağı — bütün/);
    await amountBox(d, 2).fill('800');
    await d.getByRole('button', { name: /Kvartal əlavə et/ }).click();
    await pick(p, lineBox(d, 3), 'Alma bağı · 1-ci kvartal');
    await amountBox(d, 3).fill('5');
    await rowsBox(d, 3).fill('1-2');
    await persons(p, d);
    show('S0 before save', await state(p, d));
    await saveBtn(d).click();
    await p.waitForTimeout(1500);
    show('S1 POST bodies', (await sent(p)).filter((x) => /POST \S*\/v1\/finance\/events /.test(x)));
    show('S1 drawer open', await drawerOf(p).count());
    show('S1 toasts', await p.getByRole('status').allInnerTexts().catch(() => []));
    const rows = await mainLines(p, /bütün kvartallar/);
    show('S2 list rows', rows);
    const row = p.locator('main').getByText(/Alma bağı — bütün kvartallar: 1\s000/).first();
    show('S3 row found', await row.count());
    if (await row.count()) {
      await row.click();
      await p.waitForTimeout(800);
      const dlg = p.getByRole('dialog').last();
      show('S3 detail', (await dlg.innerText().catch(() => '')).split('\n').map((x) => x.trim()).filter(Boolean));
      await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
    await p.getByRole('button', { name: 'Maya', exact: true }).first().click();
    await p.waitForTimeout(1500);
    const after = await mainLines(p, /./);
    // Lines that changed: the Maya kvartal / sort figures the group lines moved.
    show('M1 Maya lines only before', before.filter((x) => !after.includes(x)));
    show('M1 Maya lines only after', after.filter((x) => !before.includes(x)));
    show('M2 explain lines with MS', await mainLines(p, /MS-\d+|hədəfli|ortaq/));
    await p.context().close();
  }

  if (part === 'mayakv') {
    // One group line «Alma bağı — bütün kvartallar» with the sort Gala, 1000 ₼: which kvartals get the Gala cost.
    const p = await login(browser, { width, path: '/finance?tab=cost-price' });
    await p.waitForTimeout(1000);
    const before = await mainLines(p, /./);
    await p.getByRole('button', { name: 'Məsrəf', exact: true }).first().click();
    await p.waitForTimeout(1200);
    const d = await openSplit(p);
    await pickStart(p, lineBox(d, 1), /^Alma bağı — bütün/);
    await pick(p, sortBox(d, 1), 'Gala');
    await amountBox(d, 1).fill('1000');
    await persons(p, d);
    await p.waitForTimeout(900);
    await saveBtn(d).click();
    await p.waitForTimeout(1500);
    await p.getByRole('button', { name: 'Maya', exact: true }).first().click();
    await p.waitForTimeout(1500);
    const after = await mainLines(p, /./);
    show('K1 lines only before', before.filter((x) => !after.includes(x)));
    show('K1 lines only after', after.filter((x) => !before.includes(x)));
    // Expand every kvartal row of the kvartal table and read its sort rows.
    const rows = p.getByRole('button', { name: /bağı · \d+-\S+ kvartal/ });
    const n = await rows.count();
    for (let i = 0; i < n; i++) await rows.nth(i).click().catch(() => {});
    await p.waitForTimeout(600);
    show('K2 kvartal table expanded', (await mainLines(p, /./)).filter((x, i, a) => /kvartal|Gala|Golden|Fuji|Rozblov|₼/.test(x)).slice(0, 120));
    await p.context().close();
  }

  if (part === 'mixed') {
    const p = await login(browser, { width, path: OPEX });
    const d = await openSplit(p);
    await persons(p, d);
    await pickStart(p, lineBox(d, 1), /^Alma bağı — bütün/);
    await amountBox(d, 1).fill('10');
    await d.getByRole('button', { name: /Kvartal əlavə et/ }).click();
    await pick(p, lineBox(d, 2), 'Alma bağı · 1-ci kvartal');
    await amountBox(d, 2).fill('15');
    await rowsBox(d, 2).fill('1-3');
    show('X1 group + kvartal rows 1-3', await state(p, d));
    await rowsBox(d, 2).fill('5-3');
    show('X2 kvartal rows 5-3', await state(p, d));
    await rowsBox(d, 2).fill('');
    await d.getByRole('button', { name: 'Sətri sil' }).first().click();
    await p.waitForTimeout(300);
    show('X3 after removing the group line', { line1: await lineBox(d, 1).inputValue(), amount: await amountBox(d, 1).inputValue(), ...(await state(p, d)) });
    await rowsBox(d, 1).fill('2');
    await pickStart(p, lineBox(d, 1), /^Şaftalı bağı — bütün/);
    show('X4 kvartal with rows → group', { rows: await rowsBox(d, 1).count(), sorts: await options(p, sortBox(d, 1)).catch(() => 'no sort picker'), ...(await state(p, d)) });
    await pickStart(p, lineBox(d, 1), /^Alma bağı · 1-ci/);
    show('X4b group → kvartal again: rows value', await rowsBox(d, 1).inputValue());
    await pickStart(p, lineBox(d, 1), /^Şaftalı bağı — bütün/);
    await d.getByRole('button', { name: /Kvartal əlavə et/ }).click();
    await pickStart(p, lineBox(d, 2), /^Şaftalı bağı — bütün/);
    await amountBox(d, 2).fill('6');
    show('X5 same group twice', await state(p, d));
    await d.getByRole('button', { name: 'Sətri sil' }).first().click();
    await p.waitForTimeout(200);
    show('X6 one line left: remove buttons', await d.getByRole('button', { name: 'Sətri sil' }).count());
    await p.context().close();
  }

  if (part === 'late') {
    for (const re of [/^Alma bağı — bütün/, /^Quba Bağı — bütün/, /^Şaftalı bağı — bütün/]) {
      const p = await login(browser, { width, path: OPEX });
      const d = await openSplit(p);
      await persons(p, d);
      await d.getByLabel(/^Tarix/).fill('2025-06-01');
      await p.waitForTimeout(300);
      await pickStart(p, lineBox(d, 1), re);
      await amountBox(d, 1).fill('10');
      show(`L1 2025-06-01 ${re.source}`, await state(p, d));
      await p.context().close();
    }
  }

  if (part === 'fail') {
    const p = await login(browser, { width, path: OPEX });
    const d = await openSplit(p);
    await persons(p, d);
    await pickStart(p, lineBox(d, 1), /^Alma bağı — bütün/);
    await amountBox(d, 1).fill('10');
    show('F0 ok', await state(p, d));
    await gate(p, [{ match: '/finance/events/preview', fail: 500 }]);
    await amountBox(d, 1).fill('11');
    show('F1 preview 500', await state(p, d));
    await gate(p, []);
    await amountBox(d, 1).fill('12');
    show('F2 next answer', await state(p, d));
    await p.context().close();
  }

  if (part === 'dbl') {
    const p = await login(browser, { width, path: OPEX });
    const d = await openSplit(p);
    await persons(p, d);
    await pickStart(p, lineBox(d, 1), /^Alma bağı — bütün/);
    await amountBox(d, 1).fill('7');
    await p.waitForTimeout(900);
    await gate(p, [{ match: '/finance/events', end: true, method: 'POST', delay: 1200 }]);
    await saveBtn(d).dblclick();
    await p.waitForTimeout(200);
    show('D1 during', { disabled: await saveBtn(d).isDisabled().catch(() => null), busy: await saveBtn(d).getAttribute('aria-busy').catch(() => null) });
    await p.waitForTimeout(2000);
    show('D2 POSTs', await hits(p));
    show('D2 drawer open', await drawerOf(p).count());
    show('D2 rows', await mainLines(p, /bütün kvartallar: 7/));
    await p.context().close();
  }

  if (part === 'farm') {
    const p = await login(browser, { width, path: OPEX });
    const d = await openSplit(p);
    await pickStart(p, lineBox(d, 1), /^Alma bağı — bütün/);
    await amountBox(d, 1).fill('30');
    await d.getByRole('combobox', { name: /^Bağ/ }).selectOption({ label: 'Şamaxı Bağı' }).catch(async () => {
      await d.locator('select').first().selectOption({ label: 'Şamaxı Bağı' });
    });
    await p.waitForTimeout(500);
    show('F1 after farm → Şamaxı', { line: await lineBox(d, 1).inputValue(), amount: await amountBox(d, 1).inputValue(), options: await options(p, lineBox(d, 1)) });
    await p.context().close();
  }

  if (part === 'all') {
    const p = await login(browser, { width, path: OPEX });
    await pickFarm(p, 'Bütün bağlar');
    const d = await openSplit(p);
    show('A1 drawer farm', await d.locator('select').first().evaluate((s) => s.options[s.selectedIndex]?.text));
    show('A1 options', await options(p, lineBox(d, 1)));
    await p.context().close();
  }

  if (part === 'roles') {
    for (const who of ['sahib', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis', 'yeni']) {
      const p = await login(browser, { width, email: `${who}@shoomla.az`, path: OPEX });
      const n = await p.getByRole('button', { name: /Yeni məsrəf/ }).count();
      let opts = null;
      if (n) {
        const d = await openSplit(p);
        opts = await options(p, lineBox(d, 1));
      }
      show(`R ${who}`, { button: n, options: opts });
      await p.context().close();
    }
  }

  if (part === 'rewrite') {
    const cases = {
      foreignSort: [{ objectGroup: 'prd-f1-alma', amount: 1000, varietyId: 'var-f1-redhaven' }],
      rowsOnGroup: [{ objectGroup: 'prd-f1-alma', amount: 1000, rowRanges: '1-2' }],
      otherFarmGroup: [{ objectGroup: 'prd-f2-uzum', amount: 1000 }],
      unknownGroup: [{ objectGroup: 'XYZ', amount: 1000 }],
      groupAndParcel: [{ objectGroup: 'ALL', parcelId: 'f1k1', amount: 1000 }],
    };
    for (const [name, lines] of Object.entries(cases)) {
      const p = await login(browser, { width, path: OPEX });
      const d = await openSplit(p);
      await persons(p, d);
      await pickStart(p, lineBox(d, 1), /^Alma bağı — bütün/);
      await amountBox(d, 1).fill('10');
      await p.waitForTimeout(900);
      await gate(p, [{ match: '/finance/events', end: true, method: 'POST', rewrite: { lines } }]);
      await saveBtn(d).click();
      await p.waitForTimeout(1200);
      show(`W ${name}`, { open: await drawerOf(p).count(), ...(await drawerOf(p).count() ? await state(p, d) : {}), rows: await mainLines(p, /bütün kvartallar: 10/) });
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
