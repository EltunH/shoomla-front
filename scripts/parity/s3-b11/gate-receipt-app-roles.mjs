// Gate S3 B11d1 (round 1) on the app: «Yeni tara qəbzi» / «Qaytar» per demo role, the no-type toast (yeni@), the
// hidden-deposit trap (deposit typed on gonder, kept on qayit at a party without an open deposit), toasts of a save and
// the period lock (R-52, set through the mock API as the Sahib).
// Usage: node scripts/parity/s3-b11/gate-receipt-app-roles.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], li[role=status], [role=status]')].map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
const state = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('[role=dialog]')].at(-1); if (!c) return null; const save = [...c.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Qəbzi yaz'); return { labels: [...c.querySelectorAll('label')].filter((e) => e.offsetParent).map((l) => l.innerText.trim()), inputs: [...c.querySelectorAll('input')].filter((e) => e.offsetParent).map((i) => `${i.type}=${i.value}`), balance: c.querySelector('[data-testid=tara-balance]')?.innerText ?? null, error: c.querySelector('[role=alert]')?.innerText.trim() ?? null, save: save ? (save.disabled ? 'disabled' : 'enabled') : null }; });
async function pick(p, label, item) {
  const input = dialog(p).getByRole('combobox', { name: label });
  if (!(await input.count())) return `(no picker ${label})`;
  await input.click();
  await wait(p, 250);
  const list = input.locator('xpath=..').getByRole('option');
  const items = await list.allInnerTexts();
  const hit = list.filter({ hasText: new RegExp(`^${item}$`) });
  if (item && (await hit.count())) await hit.first().click();
  else await p.keyboard.press('Escape');
  await wait(p);
  return items;
}
async function toTara(p) {
  await p.waitForTimeout(800);
  const tara = p.getByRole('button', { name: 'Tara', exact: true });
  if (!(await tara.count())) return false;
  await tara.click();
  await wait(p, 900);
  return true;
}

try {
  for (const who of ['sahib', 'menecer', 'muhasib', 'operator', 'baxis', 'aqronom']) {
    const p = await openApp(browser, '/materials', width, 900, `${who}@shoomla.az`);
    const ok = await toTara(p);
    if (!ok) { show(`R ${who}`, { url: p.url(), tara: false, h1: await p.locator('h1').first().innerText().catch(() => null) }); await p.context().close(); continue; }
    const btn = await p.getByRole('button', { name: 'Yeni tara qəbzi' }).count();
    const party = p.locator('section', { has: p.getByRole('heading', { name: /Balans/ }) }).getByRole('button').filter({ hasText: /tərəf/ }).first();
    let qaytar = null;
    if (await party.count()) { await party.click(); await wait(p); qaytar = await p.getByRole('dialog').getByRole('button', { name: 'Qaytar' }).count(); }
    show(`R ${who}`, { newReceipt: btn, qaytar });
    await p.context().close();
  }

  // yeni@: the empty orchard, no type → the toast, nothing opens
  {
    const p = await openApp(browser, '/materials', width, 900, 'yeni@shoomla.az');
    await toTara(p);
    const b = p.getByRole('button', { name: 'Yeni tara qəbzi' });
    show('N yeni button', { count: await b.count(), disabled: await b.isDisabled().catch(() => null) });
    if (await b.count()) { await b.click(); await wait(p, 600); show('N yeni click', { toasts: await toasts(p), open: !!(await state(p)) }); }
    await p.context().close();
  }

  // Sahib: the hidden-deposit trap, a save toast, the period lock
  const p = await openApp(browser, '/materials', width);
  let token = '';
  p.on('request', (r) => { const a = r.headers().authorization; if (a) token = a; });
  await toTara(p);
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await dialog(p).getByLabel(/^Say/).fill('1');
  await dialog(p).getByLabel(/^Depozit/).fill('5');
  await wait(p);
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption('qayit');
  await wait(p);
  await dialog(p).getByRole('combobox', { name: /^Tara növü/ }).selectOption({ label: 'Taxta palet · 15 ₼' });
  await wait(p);
  const holders = await pick(p, /^Haradan/, '');
  show('T Taxta palet holders', holders);
  for (const h of holders) { await pick(p, /^Haradan/, h); show(`T qayit ${h} (deposit 5 typed on gonder)`, await state(p)); }
  await dialog(p).getByRole('button', { name: 'İmtina' }).click();
  await wait(p);

  // the period lock: Quba Bağı locked on 2026-10-31 through the mock API
  const api = 'http://localhost:3000/v1';
  const settings = await p.evaluate(async ([api, token]) => (await fetch(`${api}/farm-settings?farmId=f1`, { headers: { Authorization: token } })).json(), [api, token]);
  const put = await p.evaluate(async ([api, token, updatedAt]) => { const r = await fetch(`${api}/farm-settings/lock-date`, { method: 'PUT', headers: { Authorization: token, 'Content-Type': 'application/json' }, body: JSON.stringify({ farmId: 'f1', lockDate: '2026-10-31', updatedAt }) }); return `${r.status} ${await r.text()}`.slice(0, 200); }, [api, token, settings?.data?.updatedAt ?? settings?.updatedAt]);
  show('L lock put', put);
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await dialog(p).getByLabel(/^Say/).fill('1');
  await dialog(p).getByLabel(/^Tarix/).fill('2026-10-15');
  await wait(p);
  await pick(p, /^Hara\b/, 'Bakı Marketləri ASC');
  show('L before save', await state(p));
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 900);
  show('L after save', { toasts: await toasts(p), state: await state(p), saveBusy: await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).getAttribute('aria-busy').catch(() => null) });
  await dialog(p).getByLabel(/^Tarix/).fill('2026-11-11');
  await wait(p, 700);
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 900);
  show('S save toast', { toasts: await toasts(p), open: !!(await state(p)) });
} finally {
  await browser.close();
}
