// Gate S3 B11d1 (round 1), both sides at one width: the overlay, the money toggle boxes (satis / qaldi / alis toggle
// off), the type the save sends after «Hara» moves to another farm (alis Quba → Şamaxı), and on the app a failed
// preview read (I-26).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-receipt-misc.mjs [width]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 600) => p.waitForTimeout(ms);

const toggle = (p, cardSel) =>
  p.evaluate((cardSel) => {
    const c = [...document.querySelectorAll(cardSel)].at(-1);
    const t = [...c.querySelectorAll('span')].find((s) => /MAYASINA|SATILIB|SƏRMAYƏ/.test(s.innerText) && !s.querySelector('span'));
    if (!t) return null;
    const boxOf = (e) => { let x = e; while (x && x !== c && !(getComputedStyle(x).borderTopWidth === '1px' && getComputedStyle(x).borderRadius === '9px')) x = x.parentElement; return x; };
    const b = boxOf(t);
    const s = getComputedStyle(t);
    const r = (e) => { const q = e.getBoundingClientRect(); return `${Math.round(q.width)}x${Math.round(q.height)}`; };
    const sw = b.querySelector('span[style*="width:36px"], button[role=switch], [role=switch]');
    return { box: `${r(b)} pad ${getComputedStyle(b).padding} bg ${getComputedStyle(b).backgroundColor} bd ${getComputedStyle(b).borderTopColor} mb ${getComputedStyle(b).marginBottom}`, text: `${r(t)} ${s.fontSize} lh ${s.lineHeight} c ${s.color}`, sw: sw ? `${r(sw)} bg ${getComputedStyle(sw).backgroundColor}` : null, card: r(c) };
  }, cardSel);

async function run(side) {
  const isProto = side === 'proto';
  const p = isProto ? await openProto(browser, width) : await openApp(browser, '/materials', width);
  const cardSel = isProto ? 'div.agri-modal-card' : '[role=dialog]';
  const bodies = [];
  if (!isProto) p.on('request', (r) => { if (r.method() === 'POST' && /tara\/receipts$/.test(r.url())) bodies.push(r.postData()); });
  if (isProto) { await protoNav(p, width, 'Materiallar & Anbar'); await p.getByRole('button', { name: /^Tara$/ }).first().click(); }
  else { await p.getByText('Anbarda', { exact: true }).first().waitFor(); await p.getByRole('button', { name: 'Tara', exact: true }).click(); }
  await wait(p, 900);
  await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
  await wait(p, 900);
  if (!isProto) {
    show('app overlay', await p.evaluate(() => { const c = [...document.querySelectorAll('[role=dialog]')].at(-1); const all = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().width >= innerWidth - 1 && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)'); return all.map((e) => `${getComputedStyle(e).backgroundColor} z ${getComputedStyle(e).zIndex}`); }));
    show('app card z', await p.evaluate(() => { let e = [...document.querySelectorAll('[role=dialog]')].at(-1); const out = []; while (e && e !== document.body) { const z = getComputedStyle(e).zIndex; if (z !== 'auto') out.push(z); e = e.parentElement; } return out; }));
  }
  const card = p.locator(cardSel).last();
  const qty = card.locator('input[type=number]').first();
  await qty.fill('1'); await qty.dispatchEvent('change'); await wait(p);
  for (const k of ['satis', 'qaldi', 'alis']) {
    await card.locator('select').first().selectOption(k);
    await wait(p);
    if (k === 'qaldi') {
      // a holder of the default type, so the value and the toggle show
      const from = card.locator('input[placeholder="yer/tərəf axtar…"]').first();
      await from.click(); await wait(p, 300);
      const item = isProto ? card.locator('[data-selbox] > div div').filter({ hasText: /^(Fermer dostu|Bakı Marketləri ASC)$/ }).first() : p.locator('[role=listbox] [role=option]').first();
      if (await item.count()) await item.click();
      await wait(p);
    }
    if (k === 'alis' && isProto) { await card.locator('button.agri-ghost', { hasText: 'SƏRMAYƏ' }).click(); await wait(p); }
    show(`${side} ${k} toggle`, await toggle(p, cardSel));
  }
  // alis: «Hara» Şamaxı Bağı → the type list of Şamaxı, the type the state keeps
  const hara = card.locator('input[placeholder="yer/tərəf axtar…"]').first();
  await hara.click(); await wait(p, 300);
  const sh = isProto ? card.locator('[data-selbox] > div div').filter({ hasText: /^Şamaxı Bağı$/ }).first() : p.locator('[role=listbox] [role=option]', { hasText: 'Şamaxı Bağı' });
  await sh.click(); await wait(p, 900);
  show(`${side} alis to Şamaxı`, await p.evaluate((cardSel) => { const c = [...document.querySelectorAll(cardSel)].at(-1); const s = c.querySelectorAll('select')[1]; return { shown: s.options[s.selectedIndex]?.text ?? null, value: s.value, options: [...s.options].map((o) => o.text), save: [...c.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Qəbzi yaz')?.disabled ?? null, saveBg: getComputedStyle([...c.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Qəbzi yaz')).backgroundColor }; }, cardSel));
  if (!isProto) {
    await card.getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 900);
    show('app alis Şamaxı POST body', bodies.at(-1) ?? null);
    // I-26: a failed preview read, then the retry
    await p.route('**/tara/receipts/preview', (route) => route.fulfill({ status: 500, body: '{"error":{"code":"INTERNAL","message":"x"}}', contentType: 'application/json' }));
    await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
    await wait(p, 1500);
    show('app preview 500', await p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].at(-1)?.innerText.split('\n').filter(Boolean)));
    await p.unroute('**/tara/receipts/preview');
    await p.getByRole('button', { name: /Yenidən cəhd et/ }).click();
    await wait(p, 1200);
    show('app after retry', await p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].at(-1)?.innerText.split('\n').filter(Boolean).slice(0, 6)));
  }
  await p.context().close();
}

try {
  await run('proto');
  await run('app');
} finally {
  await browser.close();
}
