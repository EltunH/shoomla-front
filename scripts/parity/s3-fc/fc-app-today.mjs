// S3 group FC step 1: the app's current state (read only) of every FC row on http://localhost:5173 as the Sahib,
// header farm as the app opens it (Quba Bağı): date fix box, Gəlir tara toggle, export drawer types, lot / shipment
// weights, the nits (margin colour, status filters, capex empty text, salary texts, void movement status, Maya line
// width, Ziyan header and journal-only note). Nothing is saved: drawers and dialogs are opened and closed only (MSW
// state is per page load, so another session's mock data is untouched).
// Usage: node scripts/parity/s3-fc/fc-app-today.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const dialog = (p) => p.evaluate(() => {
  const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
  if (!d) return null;
  const r = d.getBoundingClientRect();
  return {
    box: `${Math.round(r.width)}x${Math.round(r.height)}`,
    text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    disabled: [...d.querySelectorAll('button:disabled, input:disabled, select:disabled')].map((e) => `${e.tagName} ${e.innerText?.trim() || e.getAttribute('aria-label') || e.type}`),
  };
});
const go = async (p, tab) => { await p.goto(`http://localhost:5173/finance${tab ? `?tab=${tab}` : ''}`); await p.waitForLoadState('networkidle'); await wait(p, 900); };
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

const p = await openApp(browser, '/finance', width);
try {
  await step('FC5 F-9', async () => {
    await go(p, '');
    show('F-9 margin box', await p.evaluate(() => {
      const label = [...document.querySelectorAll('main div')].find((d) => d.children.length === 0 && d.innerText.trim() === 'Xalis marja');
      if (!label) return null;
      const box = label.parentElement; const fig = box.children[1];
      return { text: box.innerText.replace(/\n/g, ' | '), bg: getComputedStyle(box).backgroundColor, figColor: fig && getComputedStyle(fig).color };
    }));
  });

  await step('FC2 tara', async () => {
    await go(p, '');
    await p.getByRole('button', { name: 'Yeni gəlir' }).first().click(); await wait(p, 900);
    show('D-10 income drawer tara', await p.evaluate(() => {
      const el = [...document.querySelectorAll('[role=dialog] button')].find((b) => /Yüklə qayıdan tara/.test(b.innerText));
      return el ? { text: el.innerText.trim(), disabled: el.disabled, wrapper: el.closest('[data-coming-soon], [title]')?.getAttribute('title') ?? null } : null;
    }));
    show('D-10 drawer width', (await dialog(p))?.box);
    await p.keyboard.press('Escape'); await wait(p);
    await p.goto('http://localhost:5173/finance'); await wait(p, 900);
  });

  await step('FC3 exports', async () => {
    for (const tab of ['', 'cost-price', 'opex']) {
      await go(p, tab);
      await p.getByRole('button', { name: 'İxrac' }).first().click(); await wait(p, 800);
      const sel = p.locator('[role=dialog] select').first();
      const opts = await sel.locator('option').evaluateAll((o) => o.map((x) => `${x.value}=${x.textContent}`));
      show(`F-16 ${tab || 'income'} export initial`, { value: await sel.inputValue(), opts, text: (await dialog(p))?.text });
      for (const v of ['fin', 'maya', 'mayaiz', 'audit']) {
        await sel.selectOption(v); await wait(p, 500);
        show(`F-16 ${tab || 'income'} type ${v}`, { text: (await dialog(p))?.text?.filter((t) => /qurulmayıb|sətir|sayılır/.test(t)), disabled: (await dialog(p))?.disabled });
      }
      await p.getByRole('button', { name: 'Ləğv et' }).last().click(); await wait(p, 400);
    }
  });

  await step('FC4 lots', async () => {
    await go(p, 'storage-lots');
    show('F2-07 lot rows', await p.locator('main tbody tr').evaluateAll((r) => r.slice(0, 12).map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 160))));
    const big = p.locator('main tbody tr', { hasText: 'LT-001' }).first();
    if (await big.count()) { await big.click(); await wait(p, 900); show('F2-07 lot card LT-001', (await dialog(p))?.text); await p.keyboard.press('Escape'); await wait(p); }
    await go(p, 'shipments');
    show('F2-07 shipment rows', await p.locator('main tbody tr').evaluateAll((r) => r.slice(0, 8).map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 160))));
  });

  await step('FC1 date fix', async () => {
    await go(p, 'opex');
    await p.locator('main tbody tr').first().click(); await wait(p, 900);
    const d = await dialog(p);
    show('M-13 expense detail', { box: d?.box, text: d?.text?.slice(0, 22), disabled: d?.disabled });
    await p.keyboard.press('Escape'); await wait(p);
  });

  await step('FC5 F-6 / C-2 / C-3', async () => {
    await go(p, 'opex');
    show('F-6 opex status options', await p.locator('main select').filter({ has: p.locator('option', { hasText: 'Status — hamısı' }) }).first().locator('option').allTextContents());
    await go(p, 'capex');
    show('C-2 capex status options', await p.locator('main select').first().locator('option').allTextContents());
    await p.locator('main input[type=search], main input[placeholder^="axtar"]').first().fill('zzzzqq'); await wait(p, 1200);
    show('C-3 capex no match', await p.locator('main section').last().innerText().then((t) => t.split('\n').slice(-4)));
  });

  await step('FC5 F-13 / F-14', async () => {
    await go(p, 'opex');
    const b = p.getByRole('button', { name: 'Maaş hesabla' }).first();
    if (await b.count()) {
      await b.click(); await wait(p, 900);
      const d = await dialog(p);
      show('F-13 / F-14 salary dialog', { box: d?.box, text: d?.text?.filter((t) => /kassasına bağlıdır|hələ bitməyib|maaşları/.test(t)) });
      await p.keyboard.press('Escape'); await wait(p);
    } else show('F-13 salary button', 'absent');
  });

  await step('FC5 Y-6', async () => {
    await go(p, 'cost-price');
    const row = p.locator('main [title^="Ətraflı bax — ümumi məbləğ"]').first();
    if (await row.count()) { await row.click(); await wait(p, 800); show('Y-6 maya line detail', { box: (await dialog(p))?.box, title: (await dialog(p))?.text?.[0] }); await p.keyboard.press('Escape'); await wait(p); }
    else show('Y-6 row', 'none found');
  });

  await step('FC5 F2-09 / F2-03', async () => {
    await go(p, 'write-offs');
    show('F2-09 header buttons', await p.locator('main header button, main > div button').evaluateAll((b) => b.slice(0, 4).map((x) => x.innerText.trim())));
    const add = p.getByRole('button', { name: 'Yeni qeyd' }).first();
    if (await add.count()) {
      await add.click(); await wait(p, 900);
      for (const cat of ['Texnika', 'İnfrastruktur', 'Məhsul', 'Digər']) {
        const sel = p.locator('[role=dialog] select').filter({ has: p.locator('option', { hasText: /^Texnika$/ }) }).first();
        await sel.selectOption({ label: cat }); await wait(p, 300);
        show(`F2-03 ${cat} journal-only note`, (await dialog(p))?.text?.filter((t) => /yalnız jurnala düşür/.test(t)));
      }
      await p.keyboard.press('Escape'); await wait(p);
    }
  });

  await step('FC5 M-21', async () => {
    await go(p, 'cash');
    const voidRow = p.locator('main tr', { hasText: /ləğv/i }).first();
    if (await voidRow.count()) { await voidRow.click(); await wait(p, 800); show('M-21 void movement', (await dialog(p))?.text?.filter((t) => /LƏĞV/.test(t))); }
    else show('M-21 void row', 'none on the first page');
  });
} finally {
  await browser.close();
}
