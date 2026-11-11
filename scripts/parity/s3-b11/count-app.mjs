// S3 B11e1 on the app (MSW mock): counterpart of count-proto.mjs and the count / delete parts of
// scripts/parity/mat/tara-modals.mjs. Count: sizes, places, types, system figure, the difference states with their
// colours, reason gate, no-difference and shortfall saves; delete: refusal, card, save; stale card after voiding MS-002.
// Usage: node scripts/parity/s3-b11/count-app.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const modal = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('[role=dialog]')].at(-1);
    if (!c) return null;
    const r = c.getBoundingClientRect();
    const vis = (e) => e.offsetParent !== null;
    const d = c.querySelector('[data-testid=tara-count-diff]');
    const ds = d && getComputedStyle(d);
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean).filter((t) => t.length < 220),
      selects: [...c.querySelectorAll('select')].map((s) => `${s.value}=${s.options[s.selectedIndex]?.text} [${[...s.options].map((o) => o.text).join(' / ')}]`),
      diff: d ? `${d.innerText} | ${ds.backgroundColor} ${ds.color} ${ds.fontSize}/${ds.fontWeight} pad ${ds.padding} rad ${ds.borderRadius}` : null,
      buttons: [...c.querySelectorAll('button')].filter(vis).map((b) => { const s = getComputedStyle(b); const q = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(q.width)}x${Math.round(q.height)} ${s.backgroundColor} ${s.color} ${s.fontSize}/${s.fontWeight} pad ${s.padding} rad ${s.borderRadius} ${b.disabled ? 'disabled' : ''}`; }),
    };
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[role=status]')].map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
const dlg = (p) => p.getByRole('dialog').last();
const total = async (p, v) => { const i = dlg(p).getByLabel(/İndi neçə var/); await i.fill(v); await wait(p, 700); };

try {
  const p = await openApp(browser, '/materials', width);
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 700);
  const btn = p.getByRole('button', { name: 'Sayım', exact: true });
  show('H0 Sayım button', await btn.evaluate((b) => { const s = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} ${s.borderTopColor} ${s.backgroundColor} rad ${s.borderRadius} pad ${s.padding} ${s.fontSize}/${s.fontWeight} c ${getComputedStyle(b.lastElementChild).color} cur ${s.cursor}`; }));
  await btn.click();
  await dlg(p).getByTestId('tara-count-system').waitFor();
  show('C1 count open', await modal(p));
  for (const v of ['', '43', '40', '45', '-1', '1.5', '43.004']) { await total(p, v); show(`C3 total «${v}»`, (await modal(p)).diff); }
  await total(p, '40');
  for (const r of ['ab', 'abc']) { await dlg(p).getByLabel(/Fərqin səbəbi/).fill(r); await wait(p, 200); show(`C4 reason «${r}»`, (await modal(p)).buttons.at(-1)); }
  await dlg(p).getByLabel('Yer').selectOption({ label: 'Bakı Marketləri ASC' });
  await wait(p, 700);
  show('P1 party', (await modal(p)).text.filter((t) => /ədəd/.test(t)));
  await dlg(p).getByLabel('Tara növü').selectOption({ label: 'Bim' });
  await dlg(p).getByLabel('Yer').selectOption({ label: 'Şamaxı Bağı' });
  await wait(p, 800);
  show('P2 Şamaxı (was Bim)', (await modal(p)).selects);
  await dlg(p).getByRole('button', { name: 'İmtina' }).click();
  await wait(p);
  // saves
  await btn.click();
  await dlg(p).getByTestId('tara-count-system').waitFor();
  const sys = (await modal(p)).text.find((t) => /^\d+(\.\d+)? ədəd$/.test(t));
  await total(p, sys.split(' ')[0]);
  await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(p, 700);
  show('C6 no-diff save', { toasts: await toasts(p), open: !!(await modal(p)) });
  await btn.click();
  await dlg(p).getByTestId('tara-count-system').waitFor();
  await total(p, String(Number(sys.split(' ')[0]) - 2));
  await dlg(p).getByLabel(/Fərqin səbəbi/).fill('sınıb test');
  await wait(p, 300);
  await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(p, 900);
  show('C7 count save', await toasts(p));
  show('C7 journal top', await p.evaluate(() => [...document.querySelectorAll('li, tr')].filter((e) => /^TA-0\d\d/.test(e.innerText.trim())).slice(0, 1).map((e) => e.innerText.replace(/\n+/g, ' | '))));
  // delete
  await p.getByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Plastik yeşik' }).click();
  await wait(p);
  show('X1 with receipts', { toasts: (await toasts(p)).slice(-1), modal: await modal(p) });
  await p.getByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Köhnə səbət' }).click();
  await wait(p);
  show('X2 card', await modal(p));
  await p.keyboard.press('Escape');
  await wait(p, 300);
  show('X2 after Escape open', !!(await modal(p)));
  await dlg(p).getByRole('button', { name: 'Sil' }).click();
  await wait(p, 800);
  show('X3 toasts', (await toasts(p)).slice(-1));
  show('X3 rows', await p.getByRole('button', { name: /^Sil \(yalnız qəbzsiz növ\)/ }).count());
  // stale
  await p.goto(p.url().replace(/\/materials.*$/, '/finance?tab=opex'));
  await p.getByRole('button', { name: /MS-002/ }).first().waitFor();
  await p.getByRole('button', { name: /MS-002.*ləğv|ləğv.*MS-002/i }).first().click();
  await wait(p);
  await dlg(p).getByRole('textbox').fill('test ləğv');
  await dlg(p).getByRole('button', { name: 'Ləğv et' }).click();
  await wait(p, 900);
  show('S2 toasts', await toasts(p));
  show('S2 stale', await modal(p));
  await dlg(p).getByRole('button', { name: 'Sayıma keç' }).click();
  await wait(p, 1500);
  show('S3 after Sayıma keç', { url: new URL(p.url()).pathname, modal: (await modal(p))?.text.slice(0, 2) });
} finally {
  await browser.close();
}
