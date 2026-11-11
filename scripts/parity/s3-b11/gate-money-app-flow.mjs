// Gate S3 B11d2: the money flows of the «Tara qəbzi» form in the app, in one session with in-app navigation (a reload
// resets the MSW data). Steps:
//  Q1 qaldı (toggle on) → Gəlir drawer → save; back to Tara (sidebar) at once: journal top rows, receipt detail.
//  Q2 qaldı again with the same draft (toggle on) → the Gəlir note id vs the id the save then writes.
//  S1 satış (toggle on) → Məsrəf drawer → pick persons → save; receipt detail «Pul qeydi».
//  O1 satış toggle off / qaldı toggle off: receipt alone, view stays.
//  K1 the maya flag over a kind change satış → qaldı.
// Usage: node scripts/parity/s3-b11/gate-money-app-flow.mjs [width] [email]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], li[role=status], [role=status]')].map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
const dismissToasts = async () => undefined; // toasts are React-owned: left alone
async function toTara(p) {
  if (width < 960) {
    const menu = p.getByRole('button', { name: /menyu|Menu/i }).first();
    if (await menu.count()) { await menu.click(); await wait(p, 300); }
  }
  await p.getByRole('link', { name: /Materiallar/ }).first().click();
  await p.getByRole('button', { name: 'Tara', exact: true }).waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 600);
}
async function openForm(p, kind) {
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption(kind);
  await wait(p);
}
async function pick(p, root, label, item) {
  const input = root.getByRole('combobox', { name: label }).first();
  await input.click();
  await wait(p, 250);
  const opts = root.getByRole('listbox').getByRole('option');
  const all = await opts.allInnerTexts();
  const hit = item ? opts.filter({ hasText: item }) : opts;
  if (await hit.count()) await hit.first().click();
  else await p.keyboard.press('Escape');
  await wait(p, 300);
  return all;
}
async function qty(p, v) {
  const el = dialog(p).getByLabel('Say', { exact: false }).first();
  await el.fill(v);
  await el.blur();
  await wait(p, 700);
}
const save = async (p) => { await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click(); await wait(p, 1200); };
const journal = (p) =>
  p.evaluate(() => {
    const sec = [...document.querySelectorAll('section')].find((s) => s.querySelector('h2')?.innerText.trim() === 'Qəbz jurnalı');
    return sec ? [...sec.querySelectorAll('tbody tr')].slice(0, 4).map((r) => r.innerText.replace(/\s+/g, ' ').trim()) : null;
  });
async function detail(p, id) {
  const sec = p.locator('section:has(h2:text-is("Qəbz jurnalı"))');
  const row = sec.locator('tbody tr', { hasText: id }).first();
  if (!(await row.count())) return `(no row ${id})`;
  await row.click();
  await p.getByRole('dialog').getByText('Nə vaxt').waitFor();
  await wait(p, 300);
  const rows = await p.getByRole('dialog').evaluate((d) => d.innerText.replace(/\n+/g, ' | '));
  await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).last().click();
  await wait(p, 300);
  return rows;
}
const drawerNote = (p, name) => p.getByRole('dialog', { name }).getByLabel(/^Qeyd/).inputValue().catch(() => null);

try {
  const p = await openApp(browser, '/materials', width, 900, email);
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 700);
  show('J0 journal', await journal(p));

  // Q1
  await openForm(p, 'qaldi');
  const holders = await pick(p, dialog(p), /^Haradan/, null);
  show('Q1 holders', holders);
  await qty(p, '1');
  await save(p);
  show('Q1 url', p.url().replace(/^.*5173/, ''));
  const inc = p.getByRole('dialog', { name: 'Yeni gəlir' });
  show('Q1 drawer open', await inc.count());
  if (await inc.count()) {
    show('Q1 note', await drawerNote(p, 'Yeni gəlir'));
    await inc.getByLabel(/^Tarix/).fill(new Date().toISOString().slice(0, 10));
    await inc.getByRole('combobox', { name: /^Kateqoriya/ }).selectOption({ index: 1 });
    await pick(p, inc, /^Qəbul edən/, null);
    await wait(p, 600);
    await p.locator('button[form=finance-income]').click();
    await wait(p, 1500);
    show('Q1 toasts', await toasts(p));
    show('Q1 drawer after', await inc.count());
  }
  await dismissToasts(p);
  await toTara(p);
  show('Q1 journal after (in-app nav)', await journal(p));

  // Q2: the same draft again
  await openForm(p, 'qaldi');
  await pick(p, dialog(p), /^Haradan/, null);
  await qty(p, '1');
  await save(p);
  const q2note = await drawerNote(p, 'Yeni gəlir');
  show('Q2 note', q2note);
  if (await inc.count()) {
    await inc.getByLabel(/^Tarix/).fill(new Date().toISOString().slice(0, 10));
    await inc.getByRole('combobox', { name: /^Kateqoriya/ }).selectOption({ index: 1 });
    await pick(p, inc, /^Qəbul edən/, null);
    await wait(p, 600);
    await p.locator('button[form=finance-income]').click();
    await wait(p, 1500);
    show('Q2 toasts', await toasts(p));
  }
  await dismissToasts(p);
  await toTara(p);
  const j2 = await journal(p);
  show('Q2 journal', j2);
  for (const id of (j2 ?? []).map((r) => r.match(/TA-\d+/)?.[0]).filter(Boolean).slice(0, 2)) show(`Q2 detail ${id}`, await detail(p, id));

  // S1 satış with the maya toggle → Məsrəf drawer save
  await openForm(p, 'satis');
  await qty(p, '1');
  show('S1 buyers', await pick(p, dialog(p), /^Hara\b/, null));
  await save(p);
  show('S1 toasts', await toasts(p));
  const exp = p.getByRole('dialog', { name: 'Yeni məsrəf' });
  show('S1 drawer', await exp.count());
  let satisId = null;
  if (await exp.count()) {
    const note = await drawerNote(p, 'Yeni məsrəf');
    satisId = note?.match(/TA-\d+/)?.[0] ?? null;
    show('S1 note', note);
    await pick(p, exp, /^Tapşırıq verən/, null);
    await pick(p, exp, /^Ödəyən/, null);
    await wait(p, 600);
    const submit = p.locator('button[form=finance-expense]');
    show('S1 submit', await submit.innerText().catch(() => null));
    await submit.click().catch(() => null);
    await wait(p, 1500);
    show('S1 saved toasts', await toasts(p));
    show('S1 drawer after', await exp.count());
  }
  await dismissToasts(p);
  await toTara(p);
  if (satisId) show(`S1 detail ${satisId}`, await detail(p, satisId));

  // O1 toggles off
  await openForm(p, 'satis');
  await qty(p, '1');
  await pick(p, dialog(p), /^Hara\b/, null);
  await dialog(p).getByRole('switch', { name: /MAYASINA/ }).click();
  await wait(p);
  // K1: the flag over a kind change
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption('qaldi');
  await wait(p, 600);
  await pick(p, dialog(p), /^Haradan/, null);
  await qty(p, '1');
  show('K1 qaldi switch after satış off', await dialog(p).getByRole('switch', { name: /SATILIB/ }).getAttribute('aria-checked').catch(() => 'none'));
  await save(p);
  show('O1 qaldi off toasts', await toasts(p));
  show('O1 url', p.url().replace(/^.*5173/, ''));
  await dismissToasts(p);
  show('O1 journal', await journal(p));
  // The journal after the cache goes stale (30 s): what the backend holds.
  await p.waitForTimeout(31000);
  await p.getByRole('link', { name: /Sahə işləri|İdarə paneli/ }).first().click();
  await wait(p, 600);
  await toTara(p);
  const j3 = await journal(p);
  show('J3 journal after 31 s', j3);
  for (const id of (j3 ?? []).map((r) => r.match(/TA-\d+/)?.[0]).filter(Boolean).slice(0, 4)) show(`J3 detail ${id}`, await detail(p, id));
} finally {
  await browser.close();
}
