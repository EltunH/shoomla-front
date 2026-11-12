// Gate S3 B11e2b (round 1), app: the «Bağlararası köçürmə» block edge set on the dev server (MSW seed).
// Modes: `empty` (Şamaxı loses all its tara: order of the empty card and the block), `roles` (block and «Qaytar» per
// demo login), `fail` (GET /tara/transfers 500, then a slow read), `edge` (double click «Qaytar», Escape / outside click,
// focus, kind change and back, the POST body, a failed save), `off` (the holder type deactivated, then «Qaytar»), `en`.
// Usage: node scripts/parity/s3-b11/gate-kocur-app.mjs <mode> [width]
import { chromium, openApp } from '../proto.mjs';

const mode = process.argv[2] ?? 'edge';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 450) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const blockSel = (p) => p.locator('section', { has: p.getByRole('heading', { name: /^(Bağlararası köçürmə|Inter-orchard.*|.*transfer.*)$/i }) });
const blockRows = (p) =>
  p.evaluate(() => {
    const h = [...document.querySelectorAll('h2')].find((e) => e.innerText.trim() === 'Bağlararası köçürmə');
    const b = h?.closest('section');
    if (!b) return null;
    return { box: (() => { const r = b.getBoundingClientRect(); return `${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; })(), rows: [...b.querySelectorAll(':scope > h3, :scope > ul > li, :scope > div')].map((c) => c.innerText.replace(/\n+/g, ' · ')) };
  });
/** The Tara tab's blocks top to bottom: first text of each direct block. */
const order = (p) =>
  p.evaluate(() => {
    const intro = [...document.querySelectorAll('main p')].find((e) => e.innerText.startsWith('Hərəkət yalnız qəbzlə'));
    if (!intro) return null;
    return [...intro.parentElement.children].filter((e) => e.offsetParent !== null).map((e) => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.y)} ${e.tagName} «${e.innerText.split('\n')[0].slice(0, 50)}»`;
    });
  });
const modal = (p) =>
  dialog(p).evaluate((card) => ({
    inputs: [...card.querySelectorAll('input')].map((i) => `${i.type} «${i.value}»`),
    selects: [...card.querySelectorAll('select')].map((s) => `${s.value}=${s.options[s.selectedIndex]?.text ?? '(none)'} [${[...s.options].map((o) => o.value).join(',')}]`),
    errors: card.innerText.split('\n').filter((t) => /çatmır|seçin|yazın|eyni|AŞIR|error|xəta/i.test(t)),
  }));
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[role=status], [role=alert]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
const journalTop = (p, n = 1) => p.locator('section', { has: p.getByRole('heading', { name: 'Qəbz jurnalı' }) }).locator('tbody tr').evaluateAll((a, n) => a.slice(0, n).map((tr) => [...tr.cells].map((c) => c.innerText).join(' | ')), n);
async function appFarm(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Test Bağı/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 900);
}
async function tab(p) {
  await p.getByText(/Anbarda|Hələ/).first().waitFor({ timeout: 15000 }).catch(() => {});
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 1200);
}
const selectByText = async (select, name) =>
  select.selectOption(await select.evaluate((s, n) => [...s.options].find((o) => o.text.split(' · ')[0] === n).value, name));
async function pick(p, label, item) {
  await dialog(p).getByRole('combobox', { name: label }).click();
  await p.getByRole('option', { name: item, exact: true }).click();
  await wait(p);
}
async function itki(p, typeName, qty, from) {
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption('itki');
  await wait(p);
  await selectByText(dialog(p).getByRole('combobox', { name: /^Tara növü/ }), typeName);
  await wait(p);
  await dialog(p).getByRole('spinbutton', { name: /^Say/ }).fill(qty);
  await wait(p, 600);
  await pick(p, /^Haradan/, from);
  await dialog(p).getByRole('textbox', { name: /^İtki|^Qeyd/ }).fill('gate test');
  await wait(p);
  show(`  itki ${typeName} ${qty}`, await modal(p));
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 900);
}
const qaytar = (p, name) => blockSel(p).locator('li', { hasText: name }).getByRole('button', { name: /^(Qaytar|Return)$/ });
/** MSW override in the page (as gate-types-readfail.mjs). */
const mswUse = (p, kind) =>
  p.evaluate(async (kind) => {
    const src = await (await fetch('/src/mocks/handlers/tara.ts')).text();
    const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
    const { http, HttpResponse, delay } = await import(mswUrl);
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
    const { worker } = await import(new URL(url).pathname + new URL(url).search);
    if (kind === 'fail') worker.use(http.get('*/tara/transfers', () => HttpResponse.json({ error: { code: 'INTERNAL', message: 'gate' } }, { status: 500 })));
    if (kind === 'slow') worker.use(http.get('*/tara/transfers', async () => { await delay(3000); return undefined; }));
    if (kind === 'postfail') worker.use(http.post('*/tara/receipts', () => HttpResponse.json({ error: { code: 'INTERNAL', message: 'gate' } }, { status: 500 }), { once: true }));
    if (kind === 'reset') worker.resetHandlers();
  }, kind);
/** Log every POST body the page sends. */
const spyPosts = (p) =>
  p.evaluate(() => {
    window.__posts = [];
    const f = window.fetch;
    window.fetch = (input, init) => {
      if (init?.method === 'POST') window.__posts.push(`${String(input instanceof Request ? input.url : input).replace(location.origin, '')} ${init.body}`);
      return f(input, init);
    };
  });
const posts = (p) => p.evaluate(() => window.__posts.filter((x) => !x.includes('preview')));

try {
  if (mode === 'empty') {
    const p = await openApp(browser, '/materials', width);
    await tab(p);
    await appFarm(p, 'Şamaxı Bağı');
    show('E0 order Şamaxı', await order(p));
    await itki(p, 'Bim', '5', 'Şamaxı Bağı');
    await itki(p, 'Plastik yeşik', '50', 'Şamaxı Bağı');
    show('E1 toasts', await toasts(p));
    show('E1 order Şamaxı (no balance left)', await order(p));
    show('E1 block', await blockRows(p));
  }

  if (mode === 'roles') {
    for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az', 'muhasib@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az', 'yeni@shoomla.az']) {
      const p = await openApp(browser, '/materials', width, 900, email);
      await wait(p, 1500);
      const hasTara = await p.getByRole('button', { name: 'Tara', exact: true }).count();
      if (!hasTara) { show(email, { url: p.url(), tara: 0, text: (await p.locator('main').innerText().catch(() => '')).slice(0, 120) }); await p.context().close(); continue; }
      await tab(p);
      const farm = await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Test Bağı|QA/ }).first().innerText().catch(() => '?');
      show(`${email} ${farm.replace(/\n/g, ' ')}`, { block: await blockRows(p), qaytar: await p.getByRole('button', { name: 'Qaytar', exact: true }).count(), header: await p.getByRole('button', { name: 'Yeni tara qəbzi' }).count() });
      await p.context().close();
    }
  }

  if (mode === 'fail') {
    const p = await openApp(browser, '/materials', width);
    await wait(p, 1200);
    await mswUse(p, 'fail');
    await tab(p);
    await wait(p, 6000);
    show('F1 block on a failed read', await blockRows(p));
    show('F1 order', await order(p));
    await mswUse(p, 'reset');
    const retry = blockSel(p).getByRole('button', { name: /Yenidən/ });
    show('F2 retry buttons', await retry.count());
    if (await retry.count()) { await retry.click(); await wait(p, 1500); }
    show('F2 after retry', await blockRows(p));
    // slow: a farm switch with the read delayed — what the page shows meanwhile
    await mswUse(p, 'slow');
    await appFarm(p, 'Şamaxı Bağı');
    await wait(p, 300);
    show('F3 order while loading (Şamaxı, 3 s delay)', await order(p));
    await wait(p, 3500);
    show('F3 order after', await order(p));
  }

  if (mode === 'edge') {
    const p = await openApp(browser, '/materials', width);
    await tab(p);
    await spyPosts(p);
    // double click «Qaytar»: one dialog
    await qaytar(p, 'Bim').dblclick();
    await dialog(p).getByTestId('tara-balance').waitFor();
    await wait(p, 600);
    show('D1 dialogs after a double click', await p.getByRole('dialog').count());
    show('D1 focus', await p.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.innerText?.slice(0, 30) ?? ''}`));
    // outside click
    await p.mouse.click(5, 5);
    await wait(p);
    show('D2 after an outside click, dialogs', await p.getByRole('dialog').count());
    await dialog(p).getByRole('button', { name: 'İmtina' }).click();
    await wait(p);
    show('D3 focus after İmtina', await p.evaluate(() => `${document.activeElement?.tagName} «${document.activeElement?.innerText?.slice(0, 30) ?? ''}»`));
    // empty / 0 / negative / decimal Say on the prefilled form
    await qaytar(p, 'Bim').click();
    await dialog(p).getByTestId('tara-balance').waitFor();
    const sayBox = dialog(p).getByRole('spinbutton', { name: /^Say/ });
    for (const v of ['', '0', '-3', '0.0004', '2.5']) {
      await sayBox.fill(v);
      await wait(p, 700);
      const b = await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).isDisabled();
      show(`D4 Say «${v}»`, { ...(await modal(p)), saveDisabled: b });
    }
    // kind away and back: the link stays (P:11620 keeps every other field); «Hara» resets to empty
    const kind = dialog(p).getByRole('combobox', { name: 'Qəbz növü' });
    await kind.selectOption('gonder');
    await wait(p, 600);
    await kind.selectOption('kocur');
    await wait(p, 600);
    show('D5 after kind gonder → kocur', await modal(p));
    await pick(p, /^Hara\b/, 'Şamaxı Bağı');
    await sayBox.fill('2');
    await wait(p, 700);
    // a failed save first: the form stays with its values
    await mswUse(p, 'postfail');
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 1200);
    show('D6 failed save: dialogs / toasts', { dialogs: await p.getByRole('dialog').count(), toasts: await toasts(p), form: await modal(p).catch(() => null) });
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 1200);
    show('D7 posts', await posts(p));
    show('D7 journal', await journalTop(p, 1));
    show('D7 block', await blockRows(p));
  }

  if (mode === 'off') {
    // Şamaxı holds Quba's yeşik on its own «Plastik yeşik» (tt-f2-box): deactivate it, then «Qaytar»
    const p = await openApp(browser, '/materials', width);
    await tab(p);
    await appFarm(p, 'Şamaxı Bağı');
    const row = p.locator('li', { has: p.getByRole('button', { name: 'Plastik yeşik', exact: true }) });
    await row.getByRole('button', { name: 'Aktiv' }).click();
    await wait(p, 900);
    show('O1 toasts', await toasts(p));
    show('O1 block', await blockRows(p));
    if (await qaytar(p, 'Plastik yeşik').count()) {
      await qaytar(p, 'Plastik yeşik').click();
      await wait(p, 1500);
      show('O2 form', await modal(p).catch((e) => String(e).slice(0, 200)));
      await spyPosts(p);
      const save = dialog(p).getByRole('button', { name: 'Qəbzi yaz' });
      show('O2 save disabled', await save.isDisabled().catch(() => null));
      await save.click({ timeout: 3000 }).catch(() => {});
      await wait(p, 1200);
      show('O3 posts / toasts', { posts: await posts(p), toasts: await toasts(p) });
      // within the shown type's balance: what the save writes
      await dialog(p).getByRole('spinbutton', { name: /^Say/ }).fill('5');
      await wait(p, 900);
      show('O4 form at Say 5', await modal(p));
      await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
      await wait(p, 1500);
      show('O4 posts / toasts', { posts: await posts(p), toasts: await toasts(p) });
      show('O4 journal', await journalTop(p, 1));
      show('O4 block Şamaxı', await blockRows(p));
      await appFarm(p, 'Quba Bağı');
      show('O5 block Quba', await blockRows(p));
      show('O5 types Quba', await p.locator('section', { has: p.getByRole('heading', { name: /^Tara növləri/ }) }).locator('li').evaluateAll((a) => a.map((li) => li.innerText.replace(/\n+/g, ' · '))));
    }
  }

  if (mode === 'flip') {
    // B-13: «Qaytar» with Say above the net (60 of 55) flips the pair
    const p = await openApp(browser, '/materials', width);
    await tab(p);
    await qaytar(p, 'Bim').click();
    await dialog(p).getByTestId('tara-balance').waitFor();
    await dialog(p).getByRole('spinbutton', { name: /^Say/ }).fill('60');
    await wait(p, 900);
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 1200);
    show('X1 toasts', await toasts(p));
    show('X1 journal', await journalTop(p, 1));
    show('X1 block Quba', await blockRows(p));
    await appFarm(p, 'Şamaxı Bağı');
    show('X2 block Şamaxı', await blockRows(p));
  }

  if (mode === 'r1') {
    // R-1: a decimal tara figure in the types table, the balance block, the places dialog and the journal detail
    const p = await openApp(browser, '/materials', width);
    await tab(p);
    await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
    await dialog(p).getByTestId('tara-balance').waitFor();
    await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption('kocur');
    await wait(p);
    await selectByText(dialog(p).getByRole('combobox', { name: /^Tara növü/ }), 'Taxta palet');
    await wait(p);
    await dialog(p).getByRole('spinbutton', { name: /^Say/ }).fill('3.5');
    await wait(p, 700);
    await pick(p, /^Hara\b/, 'Şamaxı Bağı');
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 1200);
    await appFarm(p, 'Şamaxı Bağı');
    const sec = (name) => p.locator('section', { has: p.getByRole('heading', { name }) });
    show('R1 types', await sec(/^Tara növləri/).locator('li').evaluateAll((a) => a.map((li) => li.innerText.replace(/\n+/g, ' · '))));
    show('R1 balance', (await sec(/^Balans/).innerText()).split('\n').filter(Boolean).slice(0, 14));
    await sec(/^Tara növləri/).getByRole('button', { name: 'Taxta palet', exact: true }).click();
    await wait(p, 900);
    show('R1 places', (await p.getByRole('dialog').first().innerText()).split('\n').filter(Boolean));
    await p.getByRole('dialog').first().getByRole('button', { name: 'Bağla' }).last().click();
    await wait(p);
    show('R1 journal', await journalTop(p, 1));
  }

  if (mode === 'en') {
    const p = await openApp(browser, '/materials', width);
    await p.evaluate(() => localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'en' }, version: 1 })));
    await p.reload();
    await wait(p, 2500);
    await p.getByRole('button', { name: 'Containers', exact: true }).click();
    await wait(p, 1500);
    show('N1 block (en)', await p.evaluate(() => {
      const b = [...document.querySelectorAll('section')].find((s) => s.querySelector('svg.lucide-arrow-left-right'));
      return b ? b.innerText.split('\n').filter(Boolean) : null;
    }));
    const ret = p.getByRole('button', { name: 'Return', exact: true });
    show('N1 return buttons', await ret.count());
    if (await ret.count()) {
      await ret.first().click();
      await wait(p, 1500);
      show('N2 note input', await p.getByRole('dialog').first().evaluate((c) => [...c.querySelectorAll('input')].map((i) => i.value)));
    }
  }
} finally {
  await browser.close();
}
