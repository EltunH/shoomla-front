// S3 B6 gate round 1 (prototype side): «Yeni məsrəf» split lines with kvartal groups beyond the builder's proto.mjs:
// sort on a group line and save, mixed group + kvartal lines, remove / re-pick, amount edge set, farm change,
// «Bütün bağlar», QA-SEZON (archived kvartal, closed Gilas season), the Maya tab and Xərc-izahat after a group line,
// roles, double click save.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b6/gate-proto.mjs [width] [part]
//   parts: sort | mixed | edge | farm | all | qa | maya | roles | dbl
import { chromium, openFin, modal, toasts, show, finTab, finFarm, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'sort';
const browser = await chromium.launch();

const drawer = async (p) => {
  const m = await modal(p);
  return m ? { text: m.text, inputs: m.inputs, save: m.buttons.at(-1) } : null;
};
const fill = async (p, placeholder, v, nth = 0) => {
  await p.locator(`input[placeholder="${placeholder}"]`).nth(nth).fill(v);
  await p.waitForTimeout(250);
};
const ddItems = (p, label) =>
  p.evaluate((label) => {
    const dd = [...document.querySelectorAll('div[data-selbox] div')].find((d) => getComputedStyle(d).position === 'absolute' && d.offsetParent);
    if (!dd) return [];
    const kids = [...dd.children].filter((k) => k.innerText.trim());
    const hit = label === '__none' ? null : label ? kids.find((k) => k.innerText.trim() === label) : kids[0];
    if (hit) hit.click();
    return kids.map((k) => k.innerText.trim());
  }, label ?? null);
const pick = async (p, placeholder, label, nth = 0) => {
  await p.locator(`input[placeholder="${placeholder}"]`).nth(nth).click();
  await p.waitForTimeout(300);
  const items = await ddItems(p, label);
  await p.waitForTimeout(300);
  return items;
};
const btn = (p, name) => p.getByRole('button', { name, exact: true }).last().click().then(() => p.waitForTimeout(300));
const lineText = async (p) =>
  (await drawer(p)).text.filter((x) => /CƏMİ|Bütün kvartallara|₼$|Cərgə intervalı|BAĞLI|bu cərgələrdə|Kassada bu məbləğ/.test(x));
const SORT = 'sort axtar… (boş = hamısı)';
const KV = 'kvartal axtar…';

async function start(p) {
  await btn(p, 'Yeni məsrəf');
  await pick(p, 'işçi axtar…');
  await pick(p, 'işçi axtar…', null, 1);
  await btn(p, 'Kvartal üzrə bölgü');
}
const rowsWith = (p, re) =>
  p.locator('main tr.agri-row').allInnerTexts().then((r) => r.map((t) => t.replace(/\s+/g, ' ').trim()).filter((t) => re.test(t)));
const kvGrid = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('.agri-row')]
      .filter((e) => e.offsetParent && getComputedStyle(e).display === 'grid' && e.children.length >= 5 && /kvartal/.test(e.innerText))
      .map((r) => [...r.children].map((c) => c.innerText.trim().replace(/\s+/g, ' ')).join(' | ')),
  );
const viewText = (p, re) =>
  p.evaluate((src) => {
    const re = new RegExp(src);
    return document.querySelector('.agri-view')?.innerText.split('\n').map((t) => t.trim()).filter((t) => re.test(t)) ?? [];
  }, re.source);

try {
  if (part === 'sort') {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    await start(p);
    await pick(p, KV, 'Alma bağı — bütün kvartallar (4)');
    show('T1 sort list', await pick(p, SORT, 'Gala'));
    show('T1 inputs', (await drawer(p)).inputs.filter((x) => /sort|kvartal|₼/.test(x)));
    // Clear the sort: the prototype list has no «— bütün sortlar» item; typing nothing and leaving keeps it?
    await p.locator(`input[placeholder="${SORT}"]`).first().fill('');
    await p.keyboard.press('Tab');
    await p.waitForTimeout(300);
    show('T2 sort after clearing the text + Tab', (await drawer(p)).inputs.filter((x) => /sort axtar/.test(x)));
    await pick(p, SORT, 'Gala');
    // Re-pick another group: sort clears (P:15744 upd kvId, sort '', rows '').
    await pick(p, KV, 'Quba Bağı — bütün kvartallar (8)');
    show('T3 after another group', (await drawer(p)).inputs.filter((x) => /sort|kvartal/.test(x)));
    show('T3 farm group sort list', await pick(p, SORT, 'Fuji'));
    await fill(p, '₼ *', '40');
    show('T4 group + sort + 40', { text: await lineText(p), save: (await drawer(p)).save });
    await btn(p, 'Məsrəfi qeyd et');
    show('T5 toasts', await toasts(p));
    show('T5 rows', await rowsWith(p, /bütün kvartallar/));
    const row = p.locator('main tr.agri-row', { hasText: 'hədəf: Fuji' }).first();
    if (await row.count()) {
      await row.click();
      await p.waitForTimeout(500);
      show('T6 detail', (await modal(p))?.text);
    }
    await p.context().close();
  }

  if (part === 'mixed') {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    await start(p);
    await pick(p, KV, 'Alma bağı — bütün kvartallar (4)');
    await fill(p, '₼ *', '10');
    await btn(p, '+ Kvartal əlavə et');
    await pick(p, KV, 'Alma bağı · 1-ci kvartal', 1);
    await fill(p, '₼ *', '15', 1);
    await fill(p, 'cərgə — məs. 1-15 (istəyə görə)', '1-3');
    show('X1 group + kvartal rows 1-3', { text: await lineText(p), inputs: (await drawer(p)).inputs.filter((x) => /kvartal|₼|cərgə|sort/.test(x)), save: (await drawer(p)).save });
    await fill(p, 'cərgə — məs. 1-15 (istəyə görə)', '5-3');
    show('X2 kvartal rows 5-3', { text: await lineText(p), save: (await drawer(p)).save });
    await fill(p, 'cərgə — məs. 1-15 (istəyə görə)', '');
    // Remove the first (group) line.
    await p.getByTitle('Sətri sil').first().click();
    await p.waitForTimeout(300);
    show('X3 after removing the group line', { text: await lineText(p), inputs: (await drawer(p)).inputs.filter((x) => /kvartal|₼|cərgə|sort/.test(x)) });
    // Re-pick the single kvartal as a group: rows input goes, hint comes.
    await fill(p, 'cərgə — məs. 1-15 (istəyə görə)', '2');
    await pick(p, KV, 'Şaftalı bağı — bütün kvartallar (3)');
    show('X4 kvartal with rows → group', { text: await lineText(p), inputs: (await drawer(p)).inputs.filter((x) => /kvartal|₼|cərgə|sort/.test(x)) });
    // Remove the only line: one empty line stays.
    await btn(p, '+ Kvartal əlavə et');
    await p.getByTitle('Sətri sil').first().click();
    await p.waitForTimeout(200);
    await p.getByTitle('Sətri sil').first().click().catch(() => {});
    await p.waitForTimeout(300);
    show('X5 after removing down to one', { inputs: (await drawer(p)).inputs.filter((x) => /kvartal|₼|cərgə|sort/.test(x)), remove: await p.getByTitle('Sətri sil').count() });
    // Same group again on two lines.
    await pick(p, KV, 'Nar bağı — bütün kvartallar (1)');
    await fill(p, '₼ *', '5');
    await btn(p, '+ Kvartal əlavə et');
    await pick(p, KV, 'Nar bağı — bütün kvartallar (1)', 1);
    await fill(p, '₼ *', '6', 1);
    show('X6 same group twice', { text: await lineText(p), save: (await drawer(p)).save, nar: await pick(p, SORT, '__none').catch(() => 'no sort picker') });
    await p.keyboard.press('Escape');
    await p.context().close();
  }

  if (part === 'edge') {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    await start(p);
    await pick(p, KV, 'Alma bağı — bütün kvartallar (4)');
    await p.locator('input[placeholder="₼ *"]').first().focus();
    await p.keyboard.press('Tab');
    await p.waitForTimeout(300);
    show('E0 Tab without typing', { text: await lineText(p), save: (await drawer(p)).save });
    for (const v of ['0', '0.5', '0.004', '-5', '99999999', '50.5', '50.5']) {
      await fill(p, '₼ *', v);
      show(`E1 amount «${v}»`, { text: await lineText(p), save: (await drawer(p)).save });
    }
    const box = p.locator('input[placeholder="₼ *"]').first();
    await box.fill('');
    await box.pressSequentially('abc');
    await p.waitForTimeout(250);
    show('E1 amount typed «abc»', { value: await box.inputValue(), text: await lineText(p), save: (await drawer(p)).save });
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    show('E2 Escape → drawer still open', Boolean(await modal(p)));
    await p.mouse.click(5, 450);
    await p.waitForTimeout(300);
    show('E3 outside click → drawer still open', Boolean(await modal(p)));
    await p.context().close();
  }

  if (part === 'farm') {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    await start(p);
    await pick(p, KV, 'Alma bağı — bütün kvartallar (4)');
    await fill(p, '₼ *', '30');
    await p.locator('select').filter({ has: p.locator('option', { hasText: 'Şamaxı Bağı' }) }).last().selectOption({ label: 'Şamaxı Bağı' });
    await p.waitForTimeout(400);
    show('F1 after farm → Şamaxı', { inputs: (await drawer(p)).inputs.filter((x) => /select|kvartal|₼|sort/.test(x)), text: await lineText(p) });
    show('F1 options', await pick(p, KV, '__none'));
    await p.context().close();
  }

  if (part === 'all') {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Bütün bağlar' });
    await start(p);
    show('A1 drawer farm + options', { farm: (await drawer(p)).inputs[0], options: await pick(p, KV, '__none') });
    await p.context().close();
  }

  if (part === 'qa') {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'QA-SEZON' });
    await start(p);
    show('Q1 QA-SEZON options', await pick(p, KV, '__none'));
    await p.keyboard.press('Escape');
    await p.context().close();
    // Closed Gilas season 01.01.2026 – 31.08.2026: a group line dated 2026-03-01.
    for (const group of [/^QA-SEZON — bütün/, /^Gilas bağı — bütün/, /^Alma bağı — bütün/]) {
      const q = await openFin(browser, width, { tab: 'Məsrəf', farm: 'QA-SEZON' });
      await start(q);
      // The drawer's date input is the last one (the first is the page filter: map «Live checks»).
      await q.locator('input[type="date"]').last().fill('2026-03-01');
      await q.waitForTimeout(300);
      show('Q2 drawer date', (await drawer(q)).inputs.filter((x) => /^date/.test(x)));
      const items = await pick(q, KV, '__none');
      const label = items.find((x) => group.test(x));
      await q.keyboard.press('Escape');
      if (label) await pick(q, KV, label);
      await fill(q, '₼ *', '10');
      show(`Q2 late ${label}`, { text: (await drawer(q)).text.filter((x) => /BAĞLI|CƏMİ|₼$/.test(x)), save: (await drawer(q)).save, sorts: await pick(q, SORT, '__none').catch(() => 'none') });
      await q.context().close();
    }
  }

  if (part === 'maya') {
    const p = await openFin(browser, width, { tab: 'Maya', farm: 'Quba Bağı' });
    show('M0 kvartal grid before', await kvGrid(p));
    await finTab(p, 'Məsrəf');
    await start(p);
    await pick(p, KV, 'Alma bağı — bütün kvartallar (4)');
    await pick(p, SORT, 'Gala');
    await fill(p, '₼ *', '1000');
    await btn(p, '+ Kvartal əlavə et');
    await pick(p, KV, 'Quba Bağı — bütün kvartallar (8)', 1);
    await fill(p, '₼ *', '800', 1);
    await btn(p, 'Məsrəfi qeyd et');
    show('M1 toasts', await toasts(p));
    show('M1 row', await rowsWith(p, /bütün kvartallar: 1 000|bütün kvartallar: 1000/));
    await finTab(p, 'Maya');
    show('M2 kvartal grid after', await kvGrid(p));
    show('M3 explain rows with the record', await viewText(p, /MS-12\d|hədəfli|ortaq — çəki/));
    await p.context().close();
  }

  if (part === 'hint') {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    await start(p);
    await pick(p, KV, 'Alma bağı — bütün kvartallar (4)');
    show('H1 hint measured', await p.locator('span', { hasText: /^Bütün kvartallara aiddir/ }).first().evaluate((e) => {
      const c = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      return { fontSize: c.fontSize, color: c.color, w: Math.round(r.width), x: Math.round(r.x) };
    }));
    show('H1 page scroll', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
    await p.context().close();
  }

  if (part === 'roles') {
    for (const [role, email] of Object.entries(LOGINS)) {
      const p = await openFin(browser, width, { email, tab: 'Məsrəf' });
      show(`R ${role} «Yeni məsrəf»`, await p.getByRole('button', { name: 'Yeni məsrəf', exact: true }).count());
      await p.context().close();
    }
  }

  if (part === 'dbl') {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    await start(p);
    await pick(p, KV, 'Alma bağı — bütün kvartallar (4)');
    await fill(p, '₼ *', '7');
    await p.getByRole('button', { name: 'Məsrəfi qeyd et', exact: true }).last().dblclick();
    await p.waitForTimeout(800);
    show('D1 rows with «bütün kvartallar: 7 ₼»', await rowsWith(p, /bütün kvartallar: 7 ₼/));
    await p.context().close();
  }
} finally {
  await browser.close();
}
void finFarm;
