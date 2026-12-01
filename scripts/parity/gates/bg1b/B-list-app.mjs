// Gate BG1b round 1, checker B: «Günəmuzd kateqoriyaları» list (RS2a) on the app: header, banner, columns, rows, cell
// click → detail, detail Escape / outside, switch off / on / double click, search, delete free / warn / blocked.
// Usage: node scripts/parity/gates/bg1b/B-list-app.mjs [width] [email]
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const phone = width < 820;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await launchLocked();
try {
  const page = await openApp(browser, '/registry/workers', width, 900, email);
  const seen = { writes: [], bad: [], errors: [] };
  page.on('request', (r) => { const u = new URL(r.url()); if (!u.pathname.startsWith('/v1/') || r.method() === 'GET') return; seen.writes.push(`${r.method()} ${u.pathname}${u.search} ${r.postData() ?? ''}`); });
  page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && !/refresh/.test(r.url()) && seen.bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
  page.on('console', (m) => m.type() === 'error' && seen.errors.push(m.text().slice(0, 160)));
  const wait = (ms = 600) => page.waitForTimeout(ms);
  const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); await wait(400); } };
  const toasts = () => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
  const st = (loc, ks = ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'padding', 'cursor', 'opacity', 'lineHeight', 'letterSpacing', 'textTransform', 'marginBottom']) => loc.evaluate((e, ks) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const o = { box: [r.x, r.y, r.width, r.height].map(Math.round).join(',') }; for (const k of ks) o[k] = c[k]; return o; }, ks);
  const dialogInfo = () => page.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((e) => e.getClientRects().length).at(-1);
    if (!d) return null;
    const r = d.getBoundingClientRect();
    return { box: [r.x, r.y, r.width, r.height].map(Math.round).join(','), z: getComputedStyle(d.parentElement).zIndex, text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean), buttons: [...d.querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); const rr = b.getBoundingClientRect(); return `${b.innerText.trim() || b.getAttribute('aria-label')}|${c.backgroundColor}|${c.color}|${c.borderTopColor}|${Math.round(rr.width)}x${Math.round(rr.height)}|dis=${b.disabled}`; }) };
  });
  const rows = () => page.evaluate((isPhone) => {
    if (isPhone) { const l = document.querySelector('[aria-label="Siyahının qeydləri"]'); return l ? [...l.querySelectorAll('li')].map((li) => { const r = li.getBoundingClientRect(); return `${li.innerText.replace(/\n/g, ' | ')} [${Math.round(r.width)}x${Math.round(r.height)}] sw=${li.querySelector('[role=switch]') ? li.querySelector('[role=switch]').getAttribute('aria-checked') : '-'}`; }) : []; }
    return [...document.querySelectorAll('table tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => { const sw = td.querySelector('[role=switch]'); if (sw) return `sw[${sw.getAttribute('aria-checked')}|${sw.title}]`; return td.innerText.trim() || [...td.querySelectorAll('button')].map((b) => `btn:${b.getAttribute('aria-label') || b.title}`).join(','); }).join(' | ') + ` (op ${getComputedStyle(tr).opacity}, h ${Math.round(tr.getBoundingClientRect().height)})`);
  }, phone);
  await wait(1200);
  console.log(`== ${email} @${width}`);
  show('url', page.url());
  show('h1', await page.locator('main h1').first().innerText().catch(() => null));
  show('subtitle', await page.locator('main h1 + *').first().innerText().catch(() => null));
  show('header buttons', await page.locator('main').first().evaluate((m) => [...m.querySelectorAll('button')].slice(0, 6).map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${b.innerText.trim() || b.getAttribute('aria-label')}|${Math.round(r.width)}x${Math.round(r.height)}|${c.backgroundColor}|${c.padding}`; })));
  const banner = page.locator('main').getByText(/Günəmuzd briqada mənbələri/).first();
  show('banner text', await banner.evaluate((e) => e.closest('div').innerText).catch(() => null));
  show('banner box', await st(banner.locator('xpath=ancestor::div[1]')).catch(() => null));
  show('read-only callout', await page.getByText(/rolunuz yalnız baxışdır/).count());
  if (!phone) {
    show('th', await page.locator('table thead th').allInnerTexts());
    show('th0 style', await st(page.locator('table thead th').first()).catch(() => null));
    show('td0 style', await st(page.locator('table tbody tr td').first()).catch(() => null));
    show('td1 style', await st(page.locator('table tbody tr td').nth(1)).catch(() => null));
  } else {
    show('section select', await page.locator('main select').first().evaluate((s) => ({ value: s.value, options: [...s.options].map((o) => o.text) })).catch(() => null));
  }
  show('rows', await rows());
  // Cell click → detail.
  await step('cell click', async () => {
    if (phone) await page.locator('[aria-label="Siyahının qeydləri"] li').filter({ hasText: 'Göylərdən' }).first().click();
    else await page.locator('table tbody tr').filter({ hasText: 'Göylərdən' }).locator('td').nth(2).click();
    await wait();
    show('detail after Kişi cell click', await dialogInfo());
    await page.keyboard.press('Escape'); await wait(400);
    show('detail after Escape', (await dialogInfo())?.text?.[0] ?? null);
  });
  await step('detail outside', async () => {
    if (phone) await page.locator('[aria-label="Siyahının qeydləri"] li').filter({ hasText: 'Həmyəlidən' }).first().click();
    else await page.locator('table tbody tr').filter({ hasText: 'Həmyəlidən' }).locator('td').first().click();
    await wait();
    show('detail Həmyəlidən', await dialogInfo());
    await page.mouse.click(5, 450); await wait(400);
    show('detail after outside click', (await dialogInfo())?.text?.[0] ?? null);
    if (await dialogInfo()) { await page.keyboard.press('Escape'); await wait(300); }
  });
  await step('detail edit', async () => {
    if (phone) await page.locator('[aria-label="Siyahının qeydləri"] li').filter({ hasText: 'Alətli işçi' }).first().click();
    else await page.locator('table tbody tr').filter({ hasText: 'Alətli işçi' }).locator('td').first().click();
    await wait();
    show('detail Alətli', (await dialogInfo())?.text);
    await page.getByRole('dialog').last().getByRole('button', { name: 'Redaktə et' }).click(); await wait();
    show('edit from detail', await dialogInfo());
    await page.getByRole('dialog').last().getByRole('button', { name: 'Ləğv et' }).click(); await wait(400);
    show('after cancel', (await dialogInfo())?.text?.[0] ?? null);
  });
  // Search (frame rule, joined cell texts).
  await step('search', async () => {
    const s = page.getByPlaceholder('bu siyahıda axtar…').first();
    for (const q of ['kişi qiyməti', 'hər 5', 'göy', 'xyz']) { await s.fill(q); await wait(400); show(`search «${q}»`, (await rows()).map((r) => r.split(' | ')[0])); }
    await s.fill(''); await wait(400);
  });
  // Switch (desktop rows; phone cards per Q271 a).
  await step('switch', async () => {
    const holder = phone ? page.locator('[aria-label="Siyahının qeydləri"] li').filter({ hasText: 'Alətli işçi' }).first() : page.locator('table tbody tr').filter({ hasText: 'Alətli işçi' }).first();
    const sw = holder.getByRole('switch');
    show('switch count', await sw.count());
    if (!(await sw.count())) return;
    show('switch style', await st(sw, ['backgroundColor', 'borderRadius', 'cursor']));
    await sw.click(); await wait();
    show('deactivate ask', await dialogInfo());
    await page.keyboard.press('Escape'); await wait(300);
    show('after Escape on ask', { dialog: (await dialogInfo())?.text?.[0] ?? null, checked: await sw.getAttribute('aria-checked'), writes: seen.writes.splice(0) });
    await sw.click(); await wait(400);
    await page.locator('[role=dialog], [role=alertdialog]').last().getByRole('button').filter({ hasText: /Deaktiv/ }).last().dblclick(); await wait(1200);
    show('switch off', { writes: seen.writes.splice(0), toasts: await toasts(), row: (await rows()).find((r) => r.includes('Alətli')) });
    await sw.dblclick(); await wait(1500);
    show('switch on dblclick', { writes: seen.writes.splice(0), toasts: await toasts(), row: (await rows()).find((r) => r.includes('Alətli')) });
  });
  show('/v1 >= 400', [...new Set(seen.bad)]);
  show('console errors', seen.errors);
} finally {
  await browser.close();
}
