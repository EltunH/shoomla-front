// Gate A3-SZ S2 round 2, app only: the «Sezonu bağla» save answered with a fault after the mutate → mutateAsync change
// (CloseSeasonDialog.tsx:164), with and without «Ləğv» while it is pending. window.fetch is wrapped in the page (MSW
// answers inside the service worker); the POST is held 1.5 s, then answered with the fault.
// Usage: node scripts/parity/a3-sz/gate-s2/r2-close-faults.mjs <422|409|500|net> [cancel]
import { chromium, open, openClose, show } from '../gate-s1/lib.mjs';

const mode = process.argv[2] ?? '500';
const cancel = process.argv[3] === 'cancel';
const browser = await chromium.launch();
const dialogOpen = (p) => p.evaluate(() => Boolean(document.querySelector('[role="dialog"]')));
const toastTexts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[role="status"], [role="alert"]')]
      .filter((e) => e.getClientRects().length && e.closest('[data-toaster]'))
      .map((e) => e.innerText.trim().replace(/\s+/g, ' ')),
  );

try {
  const p = await open(browser, 'app', 1280);
  const gets = [];
  p.on('request', (r) => {
    if (r.method() === 'GET' && /seasons/.test(r.url())) gets.push(r.url().split('/v1/')[1]);
  });
  await p.evaluate((mode) => {
    const real = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (!/\/close$/.test(url) || init?.method !== 'POST') return real(input, init);
      await new Promise((r) => setTimeout(r, 1500));
      const err = (status, code, message, extra = {}) =>
        new Response(JSON.stringify({ error: { code, message, requestId: 'gate', ...extra } }), {
          status,
          headers: { 'content-type': 'application/json' },
        });
      if (mode === '422') return err(422, 'VALIDATION', 'A reason is required', { rule: 'R-07a-checks', details: { warnings: [] } });
      if (mode === '409') return err(409, 'STALE_UPDATE', 'stale');
      if (mode === '500') return err(500, 'INTERNAL', 'boom');
      throw new TypeError('Failed to fetch');
    };
  }, mode);
  await openClose(p);
  if (await p.locator('[role="dialog"] textarea').count()) await p.locator('[role="dialog"] textarea').fill('abc');
  await p.waitForTimeout(600);
  const before = gets.length;
  await p.getByRole('button', { name: /^Sezonu bağla$/ }).last().click();
  await p.waitForTimeout(300);
  if (cancel) await p.getByRole('button', { name: /^Ləğv$/ }).last().click();
  show('dialog open during pending', await dialogOpen(p));
  const seen = new Set();
  for (let i = 0; i < 14; i++) {
    await p.waitForTimeout(250);
    for (const t of await toastTexts(p)) seen.add(t);
  }
  show(`${mode}${cancel ? ' cancel' : ''} toasts`, [...seen]);
  show('dialog open', await dialogOpen(p));
  if (await dialogOpen(p)) {
    show('reason kept', await p.locator('[role="dialog"] textarea').inputValue().catch(() => 'no reason field'));
    show('save', await p.getByRole('button', { name: /^Sezonu bağla$/ }).last().evaluate((b) => `${getComputedStyle(b).backgroundColor} disabled=${b.disabled}`));
  }
  show('season GETs after save', gets.slice(before));
  show('blocks', await p.evaluate(() => (document.body.innerText.match(/[^\n]*→ açıq/g) ?? []).slice(0, 2)));
} finally {
  await browser.close();
}
