// Gate LGF + MX round 2: the real backend (app 5180, API 5000). One Sahib login, in-app navigation only, no sortable
// head click, no write (the export drawer is opened and cancelled; no download). 1280 then 390 in one session.
// G-1: `GET /v1/audit/fields` once per session (404) through load, searches, detail, drawer «Ləğv et», leave and
// return. G-3: «Gözləyir», «Məbləğ» send `q` alone.
// Usage: timeout 280 node scripts/parity/gates/lgf-mx/r2-backend.mjs
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5180';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await launch();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await context.newPage();
  const log = { audit: [], fields: [], exports: [], bad: [], console: [] };
  p.on('console', (m) => {
    if (m.type() === 'error') log.console.push(m.text().split('\n')[0].slice(0, 200));
  });
  p.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    const s = u.searchParams;
    const keys = [...new Set([...s.keys()])].join(',');
    if (u.pathname === '/v1/audit') {
      const j = await r.json().catch(() => null);
      log.audit.push(`${r.status()} keys=${keys} q=${s.get('q') ?? '-'} n=${j?.data?.length ?? '-'} total=${j?.meta?.total ?? '-'} ${j?.error?.code ?? ''}`);
    } else if (u.pathname === '/v1/audit/fields') log.fields.push(r.status());
    else if (u.pathname.startsWith('/v1/exports')) log.exports.push(`${r.status()} ${u.pathname} keys=${keys}`);
    else if (r.status() >= 400) log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
  });
  await p.goto(`${APP}/login`);
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await p.waitForLoadState('networkidle');
  const settle = async (ms = 900) => {
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(ms);
  };
  const go = async (to) => {
    await p.evaluate((path) => {
      window.history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, to);
    await settle();
  };
  const count = () => p.locator('span').filter({ hasText: /qeyd/ }).filter({ hasText: /\// }).first().innerText().catch(() => 'none');
  const box = p.getByRole('textbox', { name: 'jurnalda axtar — kim / modul / dəyişiklik…' });
  const search = async (text) => {
    await box.fill(text);
    await settle(1100);
  };
  const lines = async () =>
    (await p.locator('table tbody tr td[title]').evaluateAll((tds) => tds.map((td) => td.getAttribute('title')))).filter((x) => x && x.includes(':')).slice(0, 2);
  for (const w of [1280, 390]) {
    if (w === 390) {
      await p.setViewportSize({ width: 390, height: 844 });
      await go('/');
    }
    await go('/audit');
    show(`B${w} fields after load`, log.fields);
    show(`B${w} count`, await count());
    show(`B${w} change lines`, await lines());
    for (const text of ['Gözləyir', 'Məbləğ', 'giriş']) {
      log.audit.length = 0;
      await search(text);
      show(`B${w} «${text}» reads`, log.audit);
      show(`B${w} «${text}» count`, await count());
    }
    await search('');
    show(`B${w} fields after searches`, log.fields);
    const bax = p.getByRole('button', { name: /Bax/ }).first();
    if (await bax.count()) {
      await bax.click();
      await settle(600);
      show(`B${w} detail`, (await p.getByRole('dialog').innerText()).replace(/\s+/g, ' ').slice(0, 200));
      await p.keyboard.press('Escape');
      await settle(400);
      if (await p.getByRole('dialog').count()) {
        await p.getByRole('dialog').getByRole('button').first().click();
        await settle(400);
      }
    }
    show(`B${w} fields after detail open / close`, log.fields);
    await p.getByRole('button', { name: 'İxrac' }).click();
    await settle();
    await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
    await settle();
    show(`B${w} export reads`, log.exports);
    await p.getByRole('button', { name: 'Ləğv et' }).click();
    await settle(1200);
    show(`B${w} fields after drawer «Ləğv et»`, log.fields);
    await go('/');
    await go('/audit');
    show(`B${w} fields after leave + return`, log.fields);
    show(`B${w} change lines after`, await lines());
    show(`B${w} doc width`, await p.evaluate(() => document.documentElement.scrollWidth));
  }
  show('bad / console errors', { bad: log.bad, console: log.console.slice(0, 8) });
  await context.close();
} catch (error) {
  show('ERROR', String(error).split('\n').slice(0, 3).join(' / ').slice(0, 400));
} finally {
  await browser.close();
}
