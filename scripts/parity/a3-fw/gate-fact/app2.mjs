// Gate FW-02 / FW-03 round 2, app side (MSW mock): drives every FAKT state through the real dialogs and reads the
// journal cell, the text search and the detail «Axşam: fakt» box.
// States: observation (empty note blocked, padded note, «Yarımçıq»), harvest with two sorts + decimal kq + note,
// quantity 0, cancel with a padded reason, spray «Materialsız» with a note, pending «—».
// Usage: node scripts/parity/a3-fw/gate-fact/app2.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const APP = 'http://localhost:5173';

async function login(browser, email) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(`${APP}/field-work`);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(800);
  if (!p.url().includes('/field-work')) await p.goto(`${APP}/field-work`);
  await p.waitForTimeout(800);
  await clear(p);
  return p;
}
async function clear(p) {
  const c = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await c.count()) await c.first().click();
  await p.waitForTimeout(500);
}
const facts = (p) =>
  p.evaluate(() => {
    const table = [...document.querySelectorAll('table')].find((t) => /FAKT/i.test(t.innerText));
    if (!table) return [];
    const heads = [...table.rows[0].cells].map((h) => h.innerText.trim().toUpperCase());
    const fi = heads.findIndex((h) => h.includes('FAKT'));
    return [...table.rows].slice(1).map((r) => {
      const c = r.children[fi];
      if (!c) return null;
      const cs = getComputedStyle(c);
      const b = c.getBoundingClientRect();
      return { doc: /Yarpaq baxışı/.test(r.innerText) ? 'Yarpaq baxışı' : (r.innerText.match(/Sİ-\d+/) ?? [''])[0], text: c.innerText.replace(/ /g, '⍽'), font: `${cs.fontSize} ${cs.fontWeight} ${cs.color}`, w: Math.round(b.width) };
    }).filter(Boolean);
  });
const factOf = async (p, no) => (await facts(p)).find((r) => r.doc === no);
const rowCount = (p) => p.evaluate(() => [...document.querySelectorAll('tbody tr')].filter((r) => /Sİ-\d+/.test(r.innerText) && r.getBoundingClientRect().height > 0).length);
const rowDocs = (p) => p.evaluate(() => [...document.querySelectorAll('tbody tr')].filter((r) => r.getBoundingClientRect().height > 0).map((r) => (r.innerText.match(/Sİ-\d+/) ?? [''])[0]).filter(Boolean));

async function pickEmptyCombos(p, d) {
  const combos = d.getByRole('combobox');
  for (let i = 0; i < (await combos.count()); i++) {
    const c = combos.nth(i);
    if (!(await c.isVisible())) continue;
    const name = (await c.getAttribute('aria-label')) ?? '';
    if (/material|partiya|Sərf/i.test(name)) continue;
    if ((await c.evaluate((e) => e.tagName)) === 'SELECT') continue;
    if (await c.inputValue().catch(() => '')) continue;
    await c.click().catch(() => {});
    await p.waitForTimeout(250);
    const opt = p.locator('[role="option"]:visible').first();
    if (await opt.count()) await opt.click();
    await p.waitForTimeout(250);
  }
}
/** Fills every visible empty reason field (season gate, norm, PHI, re-entry) so only the fact rules decide. */
async function reasons(p, d) {
  const els = d.locator('input[type="text"]:visible, input:not([type]):visible, textarea:visible');
  for (let i = 0; i < (await els.count()); i++) {
    const e = els.nth(i);
    const label = `${(await e.getAttribute('placeholder')) ?? ''} ${(await e.getAttribute('aria-label')) ?? ''}`;
    if (/Səbəb|səbəb/.test(label) && !/dərman sifarişlə/.test(label) && !(await e.inputValue())) await e.fill('gate səbəb');
  }
  await p.waitForTimeout(200);
}
const dialogIssues = async (p) => {
  const d = p.getByRole('dialog').last();
  if (!(await d.count())) return null;
  return (await d.innerText()).split('\n').map((x) => x.trim()).filter((x) => /yazın|seçin|məcburi|tamamlanmaz|bağlanmaz|olmalı|xəta|səbəb/i.test(x)).slice(0, 10);
};
async function openComplete(p, no) {
  await p.locator('tr', { hasText: no }).first().getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(800);
  return p.getByRole('dialog').last();
}
async function submit(p, d) {
  await d.getByRole('button', { name: 'İşi tamamla' }).click();
  await p.waitForTimeout(1200);
}
async function closeDialogs(p) {
  for (let i = 0; i < 3 && (await p.getByRole('dialog').count()); i++) {
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
  }
}
async function detail(p, no) {
  await p.locator('tr', { hasText: no }).first().locator('td').first().click();
  await p.waitForTimeout(700);
  const d = p.getByRole('dialog').last();
  const t = (await d.innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
  const i = t.findIndex((x) => /Axşam: fakt/i.test(x));
  const box = await d.evaluate((el) => {
    const lab = [...el.querySelectorAll('*')].find((n) => n.children.length === 0 && /Axşam: fakt/i.test(n.textContent));
    const val = lab?.nextElementSibling ?? lab?.parentElement?.lastElementChild;
    if (!val) return null;
    const cs = getComputedStyle(val);
    return { font: `${cs.fontSize} ${cs.fontWeight} ${cs.color}`, w: Math.round(val.getBoundingClientRect().width) };
  });
  const out = { factBox: t.slice(i, i + 2), box, callouts: t.filter((x) => /^Qeyd:|Ləğv səbəbi|Materialsız tamamlanıb|Baxıldı/i.test(x)) };
  await closeDialogs(p);
  return out;
}

const browser = await chromium.launch();
try {
  const p = await login(browser, 'sahib@shoomla.az');
  const before = await facts(p);
  show('start FAKT', before.map((r) => `${r.doc} ${r.text}`));
  show('style', before.find((r) => r.doc === 'Sİ-007'));

  // O: a new Scouting plan (observation, unit null) through the plan drawer, then completed.
  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
  await p.waitForTimeout(800);
  const drawer = p.getByRole('dialog').last();
  await pickEmptyCombos(p, drawer); // responsible / category / parcel / task: first option each
  const task = drawer.getByPlaceholder('iş növü axtar…').first();
  await task.fill('Scouting');
  await p.waitForTimeout(300);
  await p.getByRole('option', { name: /Scouting/ }).first().click().catch(() => {});
  await p.waitForTimeout(300);
  const hc = drawer.getByLabel('Nəfər sayı').first();
  if ((await hc.count()) && !(await hc.inputValue())) await hc.fill('1');
  const plan = drawer.getByLabel('Səhər planı — nə görüləcək (təsvir)');
  await plan.fill('Yarpaq baxışı').catch(() => {});
  await drawer.getByRole('button', { name: 'Yadda saxla' }).click();
  await p.waitForTimeout(1200);
  if (await p.getByRole('dialog').count()) show('O drawer still open', await dialogIssues(p));
  await closeDialogs(p);
  await clear(p);
  const after = await facts(p);
  // The mock numbers new plans from db.docSequence 18 (src/mocks/db.ts:90), so the new line repeats an existing Sİ
  // number: key it by its plan text.
  const newDoc = after.some((r) => r.doc === 'Yarpaq baxışı') ? 'Yarpaq baxışı' : undefined;
  show('O new line', after.find((r) => r.doc === newDoc));
  if (newDoc) {
    let d = await openComplete(p, newDoc);
    await pickEmptyCombos(p, d);
    await submit(p, d);
    show('O empty note', { open: await p.getByRole('dialog').count(), issues: await dialogIssues(p) });
    d = p.getByRole('dialog').last();
    await d.getByPlaceholder('məs. 2-ci seksiyada mildiu əlaməti, 5 sınmış parsinka').fill('  Yarpaq sağlam  ');
    await d.getByRole('button', { name: 'Yarımçıq' }).click();
    await submit(p, d);
    show('O done', { open: await p.getByRole('dialog').count(), issues: await dialogIssues(p), fact: await factOf(p, newDoc) });
    await closeDialogs(p);
  }

  // H: harvest Sİ-012, two sorts, decimal kq, a note.
  let d = await openComplete(p, 'Sİ-012');
  await d.getByLabel('kq *').first().fill('1500,5');
  await d.getByRole('button', { name: '+ Sort əlavə et' }).click();
  await p.waitForTimeout(300);
  await pickEmptyCombos(p, d);
  await d.getByLabel('kq *').nth(1).fill('2500');
  await d.getByPlaceholder('məs. yağış düşdü, yarıda qaldı').fill('Yaxşı keyfiyyət');
  show('H total', (await d.innerText()).split('\n').filter((x) => /CƏMİ/.test(x)));
  await reasons(p, d);
  await submit(p, d);
  show('H done', { open: await p.getByRole('dialog').count(), issues: await dialogIssues(p), fact: await factOf(p, 'Sİ-012') });
  await closeDialogs(p);

  // M: quantity 0 on a prune (Sİ-028).
  d = await openComplete(p, 'Sİ-028');
  await d.getByLabel('Axşam: faktiki kəmiyyət').fill('0');
  await pickEmptyCombos(p, d);
  await reasons(p, d);
  await submit(p, d);
  show('M done', { open: await p.getByRole('dialog').count(), issues: await dialogIssues(p), fact: await factOf(p, 'Sİ-028') });
  await closeDialogs(p);

  // C: cancel Sİ-029 with a padded reason.
  await p.locator('tr', { hasText: 'Sİ-029' }).first().getByRole('button', { name: /səhər planını ləğv et/ }).first().click();
  await p.waitForTimeout(600);
  d = p.getByRole('dialog').last();
  await d.getByPlaceholder('məs. yağış düşdü, iş təxirə salındı').fill('  Külək güclü  ');
  await d.getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(1000);
  show('C done', { open: await p.getByRole('dialog').count(), fact: await factOf(p, 'Sİ-029') });
  await closeDialogs(p);

  // S: spray Sİ-014 without material, a note.
  d = await openComplete(p, 'Sİ-014');
  const cb = d.getByRole('checkbox', { name: 'Materialsız tamamla' });
  if (await cb.count()) await cb.check();
  await d.getByPlaceholder('Səbəb — məs. dərman sifarişlə birbaşa sahəyə gəlib').fill('Sifarişlə gəlib');
  await d.getByLabel('Axşam: faktiki kəmiyyət').fill('44');
  await d.getByPlaceholder('məs. yağış düşdü, yarıda qaldı').fill('Külək zəif');
  await pickEmptyCombos(p, d);
  await reasons(p, d);
  await submit(p, d);
  show('S done', { open: await p.getByRole('dialog').count(), issues: await dialogIssues(p), fact: await factOf(p, 'Sİ-014') });
  await closeDialogs(p);

  show('all FAKT now', (await facts(p)).map((r) => `${r.doc} ${r.text}`));

  // Search over the text.
  const q = p.getByRole('searchbox', { name: /sənəd №, iş/ }).first();
  for (const v of ['4000', '4 000', '4000 kq', '1500.5', '1500,5', '1500', '2500', '4,0005', '4 t', '1,5 t', 'golden 1', 'Yaxşı', 'Ləğv', 'ləğv:', 'LƏĞV', 'Külək güclü', 'materialsız', '[materialsız', 'yarpaq sağlam', '0 cərgə', '—', '  4000  ']) {
    await q.fill(v);
    await p.waitForTimeout(300);
    show(`Q «${v}»`, { n: await rowCount(p), docs: (await rowDocs(p)).slice(0, 6) });
  }
  await q.fill('');
  await p.waitForTimeout(300);

  // Detail fact box for every state.
  for (const no of [newDoc, 'Sİ-012', 'Sİ-028', 'Sİ-029', 'Sİ-014', 'Sİ-006', 'Sİ-007', 'Sİ-015'].filter(Boolean)) {
    show(`D ${no}`, await detail(p, no));
  }
} finally {
  await browser.close();
}
