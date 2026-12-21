// AGV SA-A gate round 2: edge set on the controls that read the round 1 fixes (MSW mock, :5173).
// Usage: node scripts/parity/gates/agv/sa-a-r2/r2-app.mjs [1280|390] [tail]. Out: ./out/r2-app-<w>[-tail].json
// `tail` runs only the support pill (mode B), its end and the freeze dialog.
// A failed request is forced by a fetch wrapper (window.__fail = regex source), so MSW keeps its state.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium, measure, stepper, wait } from '../../../agv/sa/lib.mjs';

const APP = 'http://localhost:5173';
const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const tail = process.argv[3] === 'tail';
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const r = {};
const step = stepper(r);

const clean = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()));
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('main tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim().slice(0, 150)));
const pagerText = (page) => page.evaluate(() => {
  const b = [...document.querySelectorAll('main button')].find((x) => /Növbəti/.test(x.innerText));
  if (!b) return null;
  const box = b.parentElement?.parentElement ?? b.parentElement;
  return { text: box.innerText.replace(/\s+/g, ' ').trim(), btns: [...box.querySelectorAll('button')].map((x) => ({ t: x.innerText.trim(), h: Math.round(x.getBoundingClientRect().height), disabled: x.disabled })) };
});
const mainText = (page) => page.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ').trim().slice(0, 400) ?? null);
const docOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const nav = async (page, label) => {
  await page.locator('nav a:visible', { hasText: label }).first().click();
  await wait(900);
};
const btn = (page, name) => page.getByRole('button', { name, exact: true });
const dlg = (page) => page.locator('[role="dialog"],[role="alertdialog"]').last();
const fail = (page, re) => page.evaluate((x) => { window.__fail = x; }, re);
const search = (page) => page.locator('main input[type="search"]');
const reqCount = (page, re) => page.evaluate((x) => window.__reqs.filter((u) => new RegExp(x).test(u)).length, re);
const navText = (page) => page.evaluate(() => [...document.querySelectorAll('nav a')].filter((a) => a.getBoundingClientRect().width > 0).map((a) => a.innerText.replace(/\s+/g, ' ').trim()));

async function startSession(page, orgName, reason, mode = 'A') {
  await nav(page, 'Müştərilər');
  await page.locator('main tbody tr', { hasText: orgName }).first().click();
  await wait(900);
  await btn(page, 'Profilə daxil ol').click();
  await wait(400);
  if (mode === 'B') await dlg(page).getByText('B · Səssiz giriş').click();
  if (mode === 'A') await dlg(page).locator('textarea').fill(reason);
  await dlg(page).getByRole('button', { name: /Sessiyanı başlat|Daxil ol|Başlat/ }).last().click();
  await wait(1100);
}

async function download(page, click) {
  const files = [];
  const onDl = async (d) => { const p = await d.path(); files.push({ name: d.suggestedFilename(), text: readFileSync(p, 'utf8') }); };
  page.on('download', onDl);
  await click();
  await wait(1500);
  page.off('download', onDl);
  return files.map((f) => { const lines = f.text.split(/\r\n/); return { name: f.name, lines: lines.length - 1, head: lines[0], sample: lines.slice(1, 4) }; });
}

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
  await context.addInitScript(() => {
    const orig = window.fetch.bind(window);
    window.__fail = null;
    window.__reqs = [];
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      window.__reqs.push(url);
      if (window.__fail && new RegExp(window.__fail).test(url)) {
        return Promise.resolve(new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'forced' } }), { status: 500, headers: { 'content-type': 'application/json' } }));
      }
      return orig(input, init);
    };
  });
  const page = await context.newPage();
  await page.clock.install();
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await btn(page, 'Daxil ol').click();
  await page.waitForURL(/\/platform$/);
  await wait(1500);

  if (!tail) {
  await step('overview', async () => {
    const alerts = await page.evaluate(() => [...document.querySelectorAll('main a, main button')].filter((a) => /›/.test(a.innerText)).map((a) => ({ t: a.innerText.replace(/\s+/g, ' ').trim().slice(0, 90), h: Math.round(a.getBoundingClientRect().height) })));
    const heads = await page.evaluate(() => [...document.querySelectorAll('main th')].map((th) => th.innerText.trim()));
    return { alerts, heads, rows: (await rows(page)).slice(0, 3), overflow: await docOverflow(page), nav: await navText(page) };
  });

  // Journal.
  await nav(page, 'Platforma auditi');
  await step('audit.start', async () => ({ text: (await mainText(page)).slice(0, 160), rows: (await rows(page)).length, pager: await pagerText(page), searchH: (await measure(page, { s: 'main input[type="search"]' })).s.h }));
  await step('audit.spaces', async () => {
    await search(page).fill('   ');
    await wait(900);
    return { rows: (await rows(page)).length, clear: await btn(page, 'Təmizlə').count(), pager: (await pagerText(page))?.text };
  });
  await step('audit.oneChar', async () => {
    await search(page).fill('F');
    await wait(900);
    return { rows: await rows(page), pager: (await pagerText(page))?.text };
  });
  await step('audit.upper', async () => {
    await search(page).fill('ŞƏFA');
    await wait(900);
    const upper = (await rows(page)).length;
    await search(page).fill('şəfa');
    await wait(900);
    return { upper, lower: (await rows(page)).length };
  });
  await step('audit.detail', async () => {
    await search(page).fill('sətir');
    await wait(900);
    return { rows: await rows(page) };
  });
  await step('audit.sameAgain', async () => {
    const before = await reqCount(page, '/platform/audit\\?');
    await search(page).fill('sətir');
    await wait(900);
    return { extraRequests: (await reqCount(page, '/platform/audit\\?')) - before, rows: (await rows(page)).length };
  });
  await search(page).fill('');
  await wait(700);
  await step('audit.sessions', async () => {
    await page.locator('main select').first().selectOption('SESSIONS');
    await wait(900);
    return { rows: await rows(page), pager: (await pagerText(page))?.text };
  });
  await step('audit.sessionsExport', async () => download(page, () => page.getByRole('button', { name: 'CSV ixrac' }).click()));
  await step('audit.sessionsNone', async () => {
    await search(page).fill('zzzzqq');
    await wait(900);
    return { text: await mainText(page), pager: await pagerText(page), overflow: await docOverflow(page) };
  });
  await search(page).fill('');
  await step('audit.silentB', async () => {
    await page.locator('main select').first().selectOption('SILENT_B');
    await wait(900);
    return { rows: await rows(page) };
  });
  await step('audit.expireFilterEmpty', async () => {
    await page.locator('main select').first().selectOption('imp_change');
    await wait(900);
    return { text: (await mainText(page)).slice(-120), pager: (await pagerText(page))?.text };
  });
  await page.locator('main select').first().selectOption('ALL');
  await wait(700);
  await step('audit.exportDouble', async () => {
    const before = await reqCount(page, '/exports');
    const files = await download(page, () => page.getByRole('button', { name: 'CSV ixrac' }).dblclick());
    return { files: files.map((f) => ({ name: f.name, lines: f.lines, head: f.head })), requests: (await reqCount(page, '/exports')) - before, toasts: await toasts(page), sub: (await mainText(page)).slice(0, 140) };
  });
  await step('audit.detailAfterExport', async () => {
    await search(page).fill('sətir');
    await wait(900);
    const found = await rows(page);
    await search(page).fill('');
    await wait(700);
    return found;
  });
  await step('audit.exportFail', async () => {
    await wait(4500);
    await fail(page, '/exports');
    await page.getByRole('button', { name: 'CSV ixrac' }).click();
    await wait(1200);
    await fail(page, null);
    return { toasts: await toasts(page), btnDisabled: await page.getByRole('button', { name: 'CSV ixrac' }).isDisabled() };
  });
  await step('audit.pills', () => page.evaluate(() => [...document.querySelectorAll('main tbody tr')].slice(0, 6).map((tr) => [...tr.querySelectorAll('td span')].filter((s) => getComputedStyle(s).backgroundColor !== 'rgba(0, 0, 0, 0)').map((s) => `${s.innerText.trim()}|${getComputedStyle(s).backgroundColor}|${Math.round(s.getBoundingClientRect().height)}`))));
  await step('audit.overflow', async () => ({ doc: await docOverflow(page), wrap: await page.locator('main .overflow-x-auto').first().evaluate((el) => ({ client: el.clientWidth, scroll: el.scrollWidth })) }));

  // Customers.
  await nav(page, 'Müştərilər');
  await step('cust.oneChar', async () => {
    await search(page).fill('X');
    await wait(900);
    return { rows: await rows(page), pager: (await pagerText(page))?.text, h: (await measure(page, { s: 'main input[type="search"]' })).s.h };
  });
  await step('cust.spaces', async () => {
    await search(page).fill('  ');
    await wait(900);
    return { rows: (await rows(page)).length, clear: await btn(page, 'Təmizlə').count() };
  });
  await step('cust.emptyChip', async () => {
    await search(page).fill('Şəfa');
    await wait(900);
    await page.locator('main button', { hasText: 'Dondurulub' }).first().click();
    await wait(900);
    return { text: (await mainText(page)).slice(-160), pager: await pagerText(page), overflow: await docOverflow(page) };
  });
  await step('cust.emptyExport', async () => {
    const files = await download(page, () => page.getByRole('button', { name: 'CSV ixrac' }).click());
    return { files, toasts: await toasts(page) };
  });
  await page.locator('main button', { hasText: 'Hamısı' }).first().click();
  await search(page).fill('');
  await wait(900);
  await step('cust.exportFail', async () => {
    await wait(4500);
    await fail(page, '/exports');
    await page.getByRole('button', { name: 'CSV ixrac' }).click();
    await wait(1200);
    await fail(page, null);
    return { toasts: await toasts(page) };
  });

  // Sessions page before any session.
  await nav(page, 'Sessiyalar');
  await step('sess.before', async () => ({ text: (await mainText(page)).slice(0, 330), rows: await rows(page), heads: await page.evaluate(() => [...document.querySelectorAll('main h2')].map((h) => h.innerText.trim())), overflow: await docOverflow(page) }));

  // Live card, then end after 2:30.
  await startSession(page, 'Şəfa Bağları', 'R2 gate run 12345');
  await nav(page, 'Sessiyalar');
  await step('sess.live', async () => page.evaluate(() => {
    const dl = document.querySelector('main dl');
    const q = dl.getBoundingClientRect();
    const box = dl.parentElement.getBoundingClientRect();
    return { dl: { w: Math.round(q.width), h: Math.round(q.height) }, box: { w: Math.round(box.width), h: Math.round(box.height) }, fields: [...dl.children].map((c) => { const z = c.getBoundingClientRect(); return `${c.innerText.replace(/\s+/g, ' ').trim().slice(0, 40)}@${Math.round(z.x)},${Math.round(z.y)}`; }), overflow: document.documentElement.scrollWidth - innerWidth };
  }));
  await step('sess.end', async () => {
    await page.clock.fastForward('02:30');
    await wait(400);
    await page.locator('main button', { hasText: 'Sessiyanı bitir' }).first().click();
    await wait(300);
    await dlg(page).getByRole('button', { name: 'Sessiyanı bitir' }).dblclick();
    await wait(1300);
    const hist = (await rows(page)).slice(0, 3);
    await nav(page, 'Platforma auditi');
    return { toasts: await toasts(page), hist, journal: (await rows(page)).slice(0, 2), endRequests: await reqCount(page, '/end') };
  });

  // Expiry with a fake clock: one imp_expire row, also after repeated reads.
  await step('expiry', async () => {
    await startSession(page, 'Şəfa Bağları', 'R2 gate expiry 12345');
    await page.clock.fastForward('30:10');
    await wait(1600);
    const t = await toasts(page);
    const banner = await page.evaluate(() => [...document.querySelectorAll('[role="status"]')].some((d) => /Aktiv sessiya/.test(d.innerText)));
    await nav(page, 'Platforma auditi');
    const j1 = (await rows(page)).filter((x) => /vaxt doldu/.test(x));
    await nav(page, 'Sessiyalar');
    const h = (await rows(page)).slice(0, 3);
    const live = (await mainText(page)).slice(0, 330);
    await nav(page, 'Müştərilər');
    await nav(page, 'Platforma auditi');
    const j2 = (await rows(page)).filter((x) => /vaxt doldu/.test(x));
    await page.locator('main select').first().selectOption('SESSIONS');
    await wait(900);
    const s = (await rows(page)).slice(0, 3);
    await page.locator('main select').first().selectOption('ALL');
    await wait(600);
    return { toasts: t, bannerLeft: banner, journalExpire1: j1, journalExpire2: j2, history: h, live, sessionsFilter: s, sub: (await mainText(page)).slice(0, 110), nav: await navText(page) };
  });

  }
  // Tenant pill, mode B.
  await step('pill', async () => {
    await startSession(page, 'Şəfa Bağları', 'R2 gate pill 12345', 'B');
    await page.locator('[role="status"] button', { hasText: 'Müştəri panelinə keç' }).click();
    await wait(2800);
    const bar = page.locator('[role="status"]', { hasText: 'Shoomla dəstək' });
    const box = await bar.evaluate((el) => { const q = el.getBoundingClientRect(); const s = getComputedStyle(el); return { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height), bottomGap: Math.round(innerHeight - q.bottom), text: el.innerText.replace(/\s+/g, ' ').trim(), bg: s.backgroundColor, radius: s.borderRadius, fs: s.fontSize, fw: s.fontWeight, btns: [...el.querySelectorAll('button')].map((b) => { const z = b.getBoundingClientRect(); return `${b.innerText.trim()}|${Math.round(z.width)}x${Math.round(z.height)}|y${Math.round(z.y)}`; }) }; });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await wait(500);
    const under = await page.evaluate(() => {
      const barEl = [...document.querySelectorAll('[role="status"]')].find((d) => d.innerText.includes('Shoomla dəstək'));
      const main = document.querySelector('main');
      const last = main?.lastElementChild?.getBoundingClientRect();
      return { barTop: Math.round(barEl.getBoundingClientRect().top), lastBottom: last ? Math.round(last.bottom) : null, overflow: document.documentElement.scrollWidth - innerWidth };
    });
    return { box, under };
  });
  await step('pillEnd', async () => {
    const bar = page.locator('[role="status"]', { hasText: 'Shoomla dəstək' });
    await bar.getByRole('button', { name: 'Sessiyanı bitir' }).click();
    await wait(400);
    await page.keyboard.press('Escape');
    await wait(300);
    const stays = await bar.count();
    await bar.getByRole('button', { name: 'Sessiyanı bitir' }).click();
    await wait(300);
    await dlg(page).getByRole('button', { name: 'Sessiyanı bitir' }).click();
    await wait(2200);
    await nav(page, 'Sessiyalar');
    return { afterEscape: stays, url: page.url(), toasts: await toasts(page), history: (await rows(page)).slice(0, 3) };
  });

  // Freeze dialog (SA-B shared change, TE-16 reads it).
  await step('freeze', async () => {
    await nav(page, 'Müştərilər');
    await page.locator('main tbody tr', { hasText: 'Şəfa Bağları' }).first().click();
    await wait(1000);
    await btn(page, 'Dondur').click();
    await wait(500);
    const d = dlg(page);
    const open = await d.evaluate((el) => { const q = el.getBoundingClientRect(); const inp = el.querySelector('input:not([type=radio]), textarea'); return { w: Math.round(q.width), text: el.innerText.replace(/\s+/g, ' ').trim().slice(0, 260), reasonTag: inp?.tagName, reasonH: inp ? Math.round(inp.getBoundingClientRect().height) : null }; });
    await d.locator('input:not([type=radio])').last().fill('R2 typed reason');
    await page.keyboard.press('Escape');
    await wait(400);
    const ask = (await page.locator('[role="dialog"],[role="alertdialog"]').allInnerTexts()).map(clean);
    await page.getByRole('button', { name: 'Formaya qayıt' }).click();
    await wait(300);
    const before = await reqCount(page, '/status');
    await d.getByRole('button', { name: 'Dondur', exact: true }).dblclick();
    await wait(1400);
    return { open, ask, statusRequests: (await reqCount(page, '/status')) - before, toasts: await toasts(page), overflow: await docOverflow(page) };
  });

  // Licences page reads (SA-B did not change them).
  await step('freeze.leftOpen', async () => (await page.locator('[role="dialog"],[role="alertdialog"]').allInnerTexts()).map(clean));
  await page.screenshot({ path: new URL(`r2-freeze-${width}.png`, outDir).pathname.slice(1) });
  for (let i = 0; i < 3 && (await page.locator('[role="dialog"],[role="alertdialog"]').count()); i++) {
    const back = page.getByRole('button', { name: /Bağla|Ləğv et|Bəli/ });
    if (await back.count()) await back.last().click(); else await page.keyboard.press('Escape');
    await wait(500);
  }
  await nav(page, 'Lisenziya');
  await step('lic', async () => ({ text: (await mainText(page)).slice(0, 300), rows: (await rows(page)).slice(0, 5), pager: (await pagerText(page))?.text, overflow: await docOverflow(page) }));
  await context.close();
} finally {
  await browser.close();
  writeFileSync(new URL(`r2-app-${width}${tail ? '-tail' : ''}.json`, outDir), JSON.stringify(r, null, 2));
}
console.log('saved', `r2-app-${width}.json`);
