// S3 B8a (audit D-1, 17r-4) app side: «Yeni gəlir» sale lot block, as `proto.mjs` of this folder.
// Dev server 5173 (MSW). A page load resets the mock DB, so a purchase lot is pushed into the page's own mock DB
// (the exact `/src/mocks/db.ts?t=…` URL the app loaded) before the drawer opens.
// Usage: node scripts/parity/s3-b8/app.mjs [width] [optional|choice|forced]
import { chromium, login, show } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'optional';
const browser = await chromium.launch();

const dialog = (p) => p.getByRole('dialog', { name: 'Yeni gəlir' });
const lotText = (p) =>
  dialog(p).evaluate((d) =>
    d.innerText.split('\n').map((x) => x.trim()).filter((x) => /lot|Lot|LT-|ÇOXDUR|Bölgü|R-43|Öz yığımı|əkilir|əkilmir|qalıq|anbardan|Bu sezon/.test(x)),
  );
const measure = (p) =>
  dialog(p).evaluate((d) => {
    const sw = d.querySelector('[role="switch"]');
    const box = sw?.closest('div.flex.flex-col');
    const r = (e) => e && e.getBoundingClientRect();
    const st = (e) => e && getComputedStyle(e);
    return {
      switch: sw && `${Math.round(r(sw).width)}x${Math.round(r(sw).height)} ${st(sw).backgroundColor}`,
      box: box && `${st(box).backgroundColor} ${st(box).borderTopColor} r${st(box).borderRadius} ${st(box).padding}`,
      selects: [...d.querySelectorAll('select')].filter((s) => /lot/i.test(s.getAttribute('aria-label') ?? '')).map((s) => ({ value: s.value, options: [...s.options].map((o) => o.text) })),
      qty: [...d.querySelectorAll('input[placeholder="kq"]')].map((i) => `${i.value}|${Math.round(r(i).width)}`),
      line: (() => {
        const sel = [...d.querySelectorAll('select')].find((x) => /Lot/.test(x.getAttribute('aria-label') ?? ''));
        if (!sel) return null;
        const row = sel.parentElement;
        const inp = row.querySelector('input');
        const span = row.querySelector('span');
        const x = row.querySelector('button');
        const add = [...d.querySelectorAll('button')].find((b) => /Lot sətri/.test(b.innerText));
        const f = (e) => e && `${Math.round(r(e).width)}x${Math.round(r(e).height)} ${st(e).fontSize}/${st(e).fontWeight} ${st(e).color} p${st(e).padding} r${st(e).borderRadius}`;
        return { row: `${Math.round(r(row).width)}x${Math.round(r(row).height)}`, select: f(sel), input: f(inp), left: f(span), x: f(x), add: f(add) };
      })(),
      save: (() => { const b = [...d.querySelectorAll('button')].find((x) => /Gəliri qeyd et/.test(x.innerText)); return b ? `${b.disabled ? 'disabled' : 'enabled'}` : null; })(),
    };
  });
async function pickCombo(p, name, query, option) {
  const box = dialog(p).getByRole('combobox', { name });
  await box.fill('');
  await box.type(query);
  await p.getByRole('option', { name: option }).first().click();
  await p.waitForTimeout(700);
}
const typeIn = async (p, name, v) => { const i = dialog(p).getByRole('textbox', { name }); await i.fill(v); await p.waitForTimeout(700); };

try {
  const p = await login(browser, { width, path: '/finance' });
  if (part !== 'optional') {
    await p.evaluate(async (variety) => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n));
      const { db } = await import(url);
      const own = db.storageLots[0];
      db.storageLots.push({ ...structuredClone(own), id: 'lot-buy', docNo: 'LT-009', businessDate: '2026-10-20', isPurchase: true, location: { kind: 'OWN' }, lines: [{ varietyName: variety, quantityGram: 50_000, unitPrice: 50 }] });
    }, part === 'forced' ? 'Aport' : 'Golden');
  }
  await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
  await dialog(p).waitFor();
  if (part === 'forced') {
    await pickCombo(p, /^Məhsul & sort/, 'Aport', /Aport — Alma · alış lotu/);
    show('F0 picked', { text: await lotText(p), m: await measure(p) });
    await typeIn(p, /^Miqdar/, '50');
    show('F1 qty 50', { text: await lotText(p), m: await measure(p) });
    await typeIn(p, /^Lotdan kq — sətir 1/, '20');
    show('F2 lot 20', { text: await lotText(p), m: await measure(p) });
  } else {
    await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    show('O0 picked', { text: await lotText(p), m: await measure(p) });
    await typeIn(p, /^Miqdar/, '50');
    if (part === 'choice') {
      await dialog(p).getByRole('button', { name: 'Lotdan', exact: true }).click();
      await p.waitForTimeout(700);
      show('C1 Lotdan', { text: await lotText(p), m: await measure(p) });
      await dialog(p).getByRole('button', { name: 'Öz yığımı', exact: true }).click();
      await p.waitForTimeout(700);
      show('C2 Öz yığımı', { text: await lotText(p), m: await measure(p) });
    } else {
      await dialog(p).getByRole('switch').click();
      await p.waitForTimeout(700);
      show('O1 on, qty 50', { text: await lotText(p), m: await measure(p) });
      for (const v of ['', '0', '20', '60', '999999', '2.5']) {
        await typeIn(p, /^Lotdan kq — sətir 1/, v);
        show(`O2 lot «${v}»`, { text: await lotText(p), save: (await measure(p)).save });
      }
      await typeIn(p, /^Lotdan kq — sətir 1/, '20');
      await dialog(p).getByRole('button', { name: 'Lot sətri' }).click();
      await p.waitForTimeout(500);
      await dialog(p).getByRole('combobox', { name: 'Lot — sətir 2' }).selectOption({ label: /LT-002/ }).catch(async () => {
        const opts = await dialog(p).getByRole('combobox', { name: 'Lot — sətir 2' }).evaluate((s) => [...s.options].map((o) => o.value));
        await dialog(p).getByRole('combobox', { name: 'Lot — sətir 2' }).selectOption(opts[2]);
      });
      await p.waitForTimeout(700);
      show('O3 second line', { text: await lotText(p), m: await measure(p) });
    }
  }
  await p.context().close();
} finally {
  await browser.close();
}
