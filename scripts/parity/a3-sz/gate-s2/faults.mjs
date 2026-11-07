// Gate A3-SZ S2 (round 1), app only: the reopen POST answered with a fault (window.fetch wrapped in the page, since MSW
// answers inside the service worker): 409, 423, 500, a network failure, and a slow success left with Escape / «Ləğv».
// Usage: node scripts/parity/a3-sz/gate-s2/faults.mjs [409|423|500|net|slow-escape|slow-cancel|slow]
import { chromium, open, show } from '../gate-s1/lib.mjs';

const mode = process.argv[2] ?? '500';
const browser = await chromium.launch();
const dialogOpen = (p) => p.evaluate(() => Boolean(document.querySelector('[role="dialog"]')));
const toastTexts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[data-sonner-toast], [role="status"], [role="alert"], li')]
      .filter((e) => e.getClientRects().length && /Sezon|xəta|Xəta|olmur|bağlantı|internet|Server/i.test(e.innerText) && e.innerText.length < 250)
      .map((e) => e.innerText.trim().replace(/\s+/g, ' ')),
  );

try {
  const p = await open(browser, 'app', 1280);
  const gets = [];
  p.on('request', (r) => {
    if (r.method() === 'GET' && /seasons/.test(r.url())) gets.push(r.url());
  });
  await p.evaluate((mode) => {
    const real = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (!/\/reopen$/.test(url) || init?.method !== 'POST') return real(input, init);
      const err = (status, code, message) =>
        new Response(JSON.stringify({ error: { code, message, requestId: 'gate' } }), { status, headers: { 'content-type': 'application/json' } });
      if (mode === '409') return err(409, 'STALE_UPDATE', 'stale');
      if (mode === '423') return err(423, 'LOCKED', 'next season has a sale');
      if (mode === '500') return err(500, 'INTERNAL', 'boom');
      if (mode === 'net') throw new TypeError('Failed to fetch');
      await new Promise((r) => setTimeout(r, 2000));
      return real(input, init);
    };
  }, mode);
  await p.getByRole('button', { name: /İdarə et/ }).first().click();
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: /Arxiv: \d+ bağlı sezon/ }).first().click();
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: /^Yenidən aç$/ }).first().click();
  await p.waitForTimeout(500);
  await p.locator('textarea').fill('Səhv bağlanıb');
  const before = gets.length;
  await p.getByRole('button', { name: /^Yenidən aç$/ }).last().click();
  if (mode.startsWith('slow')) {
    await p.waitForTimeout(300);
    show('pending save', await p.getByRole('button', { name: /^Yenidən aç$/ }).last().evaluate((b) => `${getComputedStyle(b).backgroundColor} disabled=${b.disabled} busy=${b.getAttribute('aria-busy')}`));
    if (mode === 'slow-escape') await p.keyboard.press('Escape');
    if (mode === 'slow-cancel') await p.getByRole('button', { name: /^Ləğv$/ }).last().click();
    await p.waitForTimeout(300);
    show('dialog open during pending', await dialogOpen(p));
  }
  const seen = new Set();
  for (let i = 0; i < 12; i++) {
    await p.waitForTimeout(250);
    for (const t of await toastTexts(p)) seen.add(t);
  }
  show(`${mode} toasts`, [...seen]);
  show(`${mode} dialog open`, await dialogOpen(p));
  if (await dialogOpen(p)) {
    show(`${mode} reason kept`, await p.locator('textarea').inputValue());
    show(`${mode} save`, await p.getByRole('button', { name: /^Yenidən aç$/ }).last().evaluate((b) => `${getComputedStyle(b).backgroundColor} disabled=${b.disabled}`));
  }
  show(`${mode} season GETs after save`, gets.length - before);
  show(`${mode} archive`, await p.evaluate(() => document.body.innerText.match(/Arxiv: \d+ bağlı sezon/g)));
} finally {
  await browser.close();
}
