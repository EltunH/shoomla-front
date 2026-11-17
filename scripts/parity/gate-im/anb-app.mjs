// Gate IM round 1: the opening stock import `anb` on the app (MSW): header per segment, edge rows, a save, and its
// cross-module effects (stock lines, FIFO split of a transfer, value strip, bulk price list, the anbar export, the
// period lock dialog's open items). Usage: node scripts/parity/gate-im/anb-app.mjs [width] [email]
import { appModal, chromium, flush, keepFile, nav, openApp, readDownload, show, toasts } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const user = email.split('@')[0];
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', width, 900, email);
await p.locator('main h1').first().waitFor();
await p.waitForTimeout(1000);
const errors = [];
p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
const dlg = () => p.locator('[role="dialog"]').last();
const isOpen = async () => (await p.locator('[role="dialog"]').count()) > 0;
const paste = async (text) => { await dlg().locator('textarea').fill(text); await p.waitForTimeout(1100); };
const head = () => p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(İmport|İxrac|Alış|Yeni tara qəbzi)$/.test(b.innerText.trim())).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }));
const mainLines = (re) => p.evaluate((src) => { const r = new RegExp(src); return (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter((t) => r.test(t)).slice(0, 20); }, re);
const brief = async () => { const m = await appModal(p); return m && { counts: m.counts, rows: m.rows, save: m.save, map: m.map, card: m.card }; };

try {
  show('H anbar', await head());
  const lockCount = async () => {
    // In-app navigation: a page load would reset the MSW data.
    await nav(p, 'Maliyyə');
    const lockBtn = p.locator('main button', { hasText: /Dövr kilidi|kilid/i }).first();
    let out = 'no lock button';
    if (await lockBtn.count()) {
      await lockBtn.click();
      await p.waitForTimeout(800);
      await dlg().locator('input[type=date]').first().fill('2026-12-31');
      await p.waitForTimeout(1500);
      out = await p.evaluate(() => ([...document.querySelectorAll('[role="dialog"]')].at(-1)?.innerText ?? '').split(String.fromCharCode(10)).filter((t) => /açıq işlər/.test(t)));
      await p.keyboard.press('Escape');
    }
    await nav(p, 'Materiallar & Anbar');
    return out;
  };
  show('K0 lock dialog before import (2026-12-31)', await lockCount());
  await p.getByRole('button', { name: 'Tara', exact: true }).click(); await p.waitForTimeout(700);
  show('H tara', await head());
  const hasImport = (await p.getByRole('button', { name: 'İmport', exact: true }).count()) > 0;
  if (!hasImport) throw new Error('no İmport for this user');
  await p.getByRole('button', { name: 'İmport', exact: true }).click();
  await p.waitForTimeout(400);
  show('M0 modal on Tara', (await appModal(p))?.title);
  await paste([
    'Material;Miqdar;Qiymət (₼/vahid);Qeyd',
    'Anker;1,5;;fraction of pieces',
    'Anker;.5;;leading dot',
    'Anker;5,;;trailing comma',
    'Anker;0004;;leading zeros',
    'Anker;1 000 000;;million',
    'Anker;2;0,001;tiny price',
    'Anker;3;2,256;price 3 decimals',
    'Anker;4;1 234,5;spaced price',
    'Anker;7;0;zero price',
    'Anker;7;;empty price (dup of 0?)',
    'anker ;8;; trailing space name',
    'Anker;9;₼5;currency sign',
    'Anker;10;5 ₼;currency after',
    'Anker;11;5,00;same as 5',
    'Anker;11;5;same as 5,00',
  ].join('\n'));
  show('E1 edge rows', await brief());
  // Save set.
  await paste(['Material;Miqdar;Qiymət (₼/vahid);Qeyd', 'Parsinka (stolba);10;7;gate köhnə dəftər', 'Anker;3,5;;gate qiymətsiz'].join('\n'));
  show('S0 save set', await brief());
  await dlg().getByRole('button', { name: 'Bağla', exact: true }).click();
  await p.waitForTimeout(300);
  // Before the save: Anbar segment value strip and Parsinka / Anker lines.
  await p.getByRole('button', { name: 'Anbar', exact: true }).click(); await p.waitForTimeout(700);
  show('V0 value strip before', await mainLines('Anbar dəyəri|qiymətli partiya|qiymətsiz'));
  await p.getByRole('button', { name: 'İmport', exact: true }).click();
  await p.waitForTimeout(400);
  await paste(['Material;Miqdar;Qiymət (₼/vahid);Qeyd', 'Parsinka (stolba);10;7;gate köhnə dəftər', 'Anker;3,5;;gate qiymətsiz'].join('\n'));
  await dlg().getByRole('button', { name: /^Yaz — / }).click();
  await p.waitForTimeout(1500);
  show('S1 after save', { open: await isOpen(), toast: await toasts(p) });
  show('V1 value strip after', await mainLines('Anbar dəyəri|qiymətli partiya|qiymətsiz'));
  // Expand Parsinka and Anker.
  const section = p.locator('section').filter({ has: p.getByRole('heading', { name: 'Anbarda', exact: true }) });
  for (const name of [/^Parsinka \(stolba\)/, /^Anker/]) {
    await section.getByRole('button', { name }).first().dispatchEvent('click'); await p.waitForTimeout(400);
  }
  show('L1 stock lines', await p.evaluate(() => { const h = [...document.querySelectorAll('main h2, main h3')].find((e) => e.innerText.trim() === 'Anbarda'); return h?.closest('section')?.innerText.split(String.fromCharCode(10)).map((t) => t.trim()).filter((t) => /Parsinka|Anker|anbarı|MA-0|ədəd|Transfer/.test(t)).slice(0, 30); }));
  // FIFO: the transfer split of 5 Parsinka.
  const trIdx = await section.getByRole('button', { name: /^Transfer/ }).evaluateAll((bs) => bs.findIndex((b) => { let e = b; for (let i = 0; i < 4 && e; i += 1) { e = e.parentElement; if (e && /Parsinka/.test(e.innerText) && !/Anker|Karbamid|Topaz|Bordo/.test(e.innerText)) return true; } return false; }));
  show('T00 Parsinka transfer index', trIdx);
  const trBtn = section.getByRole('button', { name: /^Transfer/ }).nth(Math.max(0, trIdx));
  show('T0 transfer buttons', await section.getByRole('button', { name: /^Transfer/ }).evaluateAll((bs) => bs.map((b) => `${b.getAttribute('aria-label') || b.innerText}`).slice(0, 6)));
  if (await trBtn.count()) {
    await trBtn.click();
    await p.waitForTimeout(800);
    const q = dlg().getByLabel(/Miqdar/).first();
    await q.fill('5');
    await p.waitForTimeout(1200);
    show('T1 transfer split 5', await p.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"]')].at(-1); const t = d?.innerText ?? ''; const i = t.indexOf('PARTİYA BÖLGÜSÜ'); return i < 0 ? t.split('\n').slice(0, 30) : t.slice(i, i + 500).split('\n'); }));
    await q.fill('15');
    await p.waitForTimeout(1200);
    show('T2 transfer split 15', await p.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"]')].at(-1); const t = d?.innerText ?? ''; const i = t.indexOf('PARTİYA BÖLGÜSÜ'); return i < 0 ? 'no split' : t.slice(i, i + 500).split('\n'); }));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
  } else show('T1 transfer', 'no Transfer button found');
  // Bulk price list.
  const bulk = p.locator('main button', { hasText: /Toplu qiymət/ }).first();
  if (await bulk.count()) {
    await bulk.click();
    await p.waitForTimeout(1000);
    show('B1 bulk price rows', await p.evaluate(() => [...document.querySelectorAll('[role="dialog"] li')].map((l) => l.innerText.replace(/\s+/g, ' ').trim()).slice(0, 12)));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
  } else show('B1 bulk price', 'no button');
  // The anbar export.
  const dls = [];
  p.on('download', (d) => dls.push(d));
  await p.getByRole('button', { name: 'İxrac', exact: true }).click();
  await p.waitForTimeout(800);
  const drawer = p.getByRole('dialog', { name: 'Hesabat ixracı' });
  if (await drawer.count()) {
    await drawer.getByRole('button', { name: 'İxrac et' }).click();
    await p.waitForTimeout(1500);
  }
  if (dls[0]) {
    const buf = await readDownload(dls[0]);
    keepFile(`anbar-export-after-import-${width}-${user}.csv`, buf);
    const text = buf.toString('utf8');
    show('X1 anbar export', { name: dls[0].suggestedFilename(), head: text.split('\r\n')[0], rows: text.split('\r\n').filter((l) => /anbarı/.test(l)) });
  } else show('X1 anbar export', { downloads: 0 });
  if (await drawer.count()) await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('K1 lock dialog after import (2026-12-31)', await lockCount());
  show('ERR page errors', errors.slice(0, 10));
} catch (error) {
  show('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  flush(`anb-app-${width}-${user}.txt`);
}
