// Gate LGF + MX round 1: the real backend (app 5180, API 5000). One Sahib login, in-app navigation only, no sortable
// head click, no write (the export drawer is opened and cancelled; no download). Widths 1280 then 390 in one session.
// Usage: timeout 280 node scripts/parity/gates/lgf-mx/r1-backend.mjs
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5180';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await launch();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await context.newPage();
  const log = { audit: [], fields: [], exports: [], bad: [], contract: [] };
  p.on('console', (m) => {
    if (m.type() === 'error') log.contract.push(m.text().split('\n')[0].slice(0, 200));
  });
  p.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    const s = u.searchParams;
    const keys = [...new Set([...s.keys()])].join(',');
    if (u.pathname === '/v1/audit') {
      const j = await r.json().catch(() => null);
      log.audit.push(`${r.status()} keys=${keys} q=${s.get('q') ?? '-'} n=${j?.data?.length ?? '-'} total=${j?.meta?.total ?? '-'} ${j?.error?.code ?? ''}`);
    } else if (u.pathname === '/v1/audit/fields') log.fields.push(`${r.status()} at ${Date.now()}`);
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
  await go('/audit');
  show('B1280 count', await count());
  show('B1280 fields after load', log.fields.length);
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const today = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;
  for (const text of ['giriş', 'login', today, 'rədd']) {
    log.audit.length = 0;
    await search(text);
    show(`B1280 «${text}» reads`, log.audit);
    show(`B1280 «${text}» count`, await count());
  }
  await search('');
  // A detail open and close: the catalogue is not read again (retryOnMount false).
  const bax = p.getByRole('button', { name: /Bax/ }).first();
  if (await bax.count()) {
    await bax.click();
    await settle(600);
    show('B1280 detail lines', (await p.getByRole('dialog').innerText()).replace(/\s+/g, ' ').slice(0, 300));
    await p.keyboard.press('Escape');
    await settle(400);
  }
  show('B1280 fields after detail', log.fields.length);
  // The export drawer: hint, then cancel (its close invalidates auditKeys.all, the catalogue key's root).
  await p.getByRole('button', { name: 'İxrac' }).click();
  await settle();
  await p.getByRole('dialog').getByRole('combobox').selectOption('audit');
  await settle();
  show('B1280 hint', (await p.getByRole('dialog').locator('p').filter({ hasText: /sətir/ }).first().innerText()).replace(/\s+/g, ' '));
  show('B1280 export reads', log.exports);
  await p.getByRole('button', { name: 'Ləğv et' }).click();
  await settle(1200);
  show('B1280 fields after drawer close', log.fields);

  await p.setViewportSize({ width: 390, height: 844 });
  await settle();
  show('B390 doc width', await p.evaluate(() => document.documentElement.scrollWidth));
  log.audit.length = 0;
  await search('giriş');
  show('B390 «giriş» reads', log.audit);
  await search('login');
  show('B390 «login» count', await count());
  await search('');
  show('B390 fields total', log.fields);
  show('bad / console errors', { bad: log.bad, console: log.contract });
  await context.close();
} finally {
  await browser.close();
}
