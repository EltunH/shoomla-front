// Gate A3-SZ S2 round 2, app only: the pending save of «Sezonu yenidən aç» and «Sezonu bağla» (POST held 2 s by a
// window.fetch wrapper, since MSW answers inside the service worker).
// Usage: node scripts/parity/a3-sz/gate-s2/r2-pending.mjs <mode> [width]
//   reopen-outside   reopen: click outside while pending
//   reopen-again     reopen: «Ləğv» while pending, open the dialog again and save a second time
//   reopen-watch     reopen: no delay; record the dialog text on every DOM change until it closes
//   close-cancel | close-escape | close-outside | close-slow   close dialog while its save is pending
//   close-again      close: «Ləğv» while pending, «Sezonu bağla» again on the same block and save a second time
import { chromium, open, openClose, show } from '../gate-s1/lib.mjs';

const mode = process.argv[2] ?? 'reopen-outside';
const width = Number(process.argv[3] ?? 1280);
const isClose = mode.startsWith('close');
const watch = mode.endsWith('-watch');
const hold = watch ? 0 : 2000;
// HOLD_OTHER=<ms>: after the save, every GET that is not a season list is held that long (a slow refresh).
const holdOther = Number(process.env.HOLD_OTHER ?? 0);
const browser = await chromium.launch();
const dialogOpen = (p) => p.evaluate(() => Boolean(document.querySelector('[role="dialog"]')));
const toastTexts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[role="status"], [role="alert"]')]
      .filter((e) => e.getClientRects().length)
      .map((e) => e.innerText.trim().replace(/\s+/g, ' ')),
  );

async function collect(p, label, ms = 4000) {
  const seen = new Set();
  for (let i = 0; i < ms / 250; i++) {
    await p.waitForTimeout(250);
    for (const t of await toastTexts(p)) seen.add(t);
  }
  show(`${label} toasts`, [...seen]);
  show(`${label} dialog open`, await dialogOpen(p));
}

try {
  const p = await open(browser, 'app', width);
  const posts = [];
  const gets = [];
  p.on('response', async (r) => {
    if (r.request().method() === 'POST' && /\/(reopen|close)$/.test(r.url())) posts.push(`${r.status()} ${r.url().split('/v1/')[1]}`);
  });
  p.on('request', (r) => {
    if (r.method() === 'GET' && /seasons/.test(r.url())) gets.push(r.url());
  });
  await p.evaluate(
    ({ hold, isClose, holdOther }) => {
      const real = window.fetch.bind(window);
      let saved = false;
      window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        const re = isClose ? /\/close$/ : /\/reopen$/;
        if (re.test(url) && init?.method === 'POST') {
          if (hold) await new Promise((r) => setTimeout(r, hold));
          const res = await real(input, init);
          saved = true;
          return res;
        }
        if (saved && holdOther && (init?.method ?? 'GET') === 'GET' && !/\/seasons(\?|$)/.test(url)) await new Promise((r) => setTimeout(r, holdOther));
        return real(input, init);
      };
    },
    { hold, isClose, holdOther },
  );
  const saveName = isClose ? /^Sezonu bağla$/ : /^Yenidən aç$/;
  const save = () => p.getByRole('button', { name: saveName }).last();
  const pendingState = () =>
    save().evaluate((b) => `${getComputedStyle(b).backgroundColor} disabled=${b.disabled} busy=${b.getAttribute('aria-busy')}`);

  const openDialog = async (first) => {
    if (isClose) {
      if (first) await openClose(p);
      else {
        await p.getByRole('button', { name: /^Sezonu bağla$/ }).first().click();
        await p.waitForTimeout(700);
      }
      if (await p.locator('[role="dialog"] textarea').count()) await p.locator('[role="dialog"] textarea').fill('abc');
      await p.waitForTimeout(600);
    } else {
      if (first) {
        await p.getByRole('button', { name: /İdarə et/ }).first().click();
        await p.waitForTimeout(600);
        await p.getByRole('button', { name: /Arxiv: \d+ bağlı sezon/ }).first().click();
        await p.waitForTimeout(400);
      }
      await p.getByRole('button', { name: /^Yenidən aç$/ }).first().click();
      await p.waitForTimeout(500);
      await p.locator('[role="dialog"] textarea').fill('Səhv bağlanıb');
    }
  };

  await openDialog(true);
  show('before: blocks', await p.evaluate(() => (document.body.innerText.match(/[^\n]*→ açıq/g) ?? []).slice(0, 4)));
  show('save before click', await pendingState());

  if (watch) {
    await p.evaluate(() => {
      // Each change of the warning text with the ms since the first record (MutationObserver, so DOM commits, not paints).
      window.__frames = [];
      let last = null;
      let t0;
      const rec = () => {
        const now = document.querySelector('[role="dialog"]');
        const text = now ? now.innerText.replace(/\s+/g, ' ').trim().slice(0, 400) : '(closed)';
        if (text === last) return;
        last = text;
        t0 = window.__t0 ?? performance.now();
        window.__frames.push(`+${Math.round(performance.now() - t0)}ms ${text}`);
      };
      rec();
      new MutationObserver(rec).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
    await p.evaluate(() => (window.__t0 = performance.now()));
    await save().click();
    await collect(p, 'watch', 3000);
    show('dialog warning text over time', await p.evaluate(() => window.__frames));
  } else {
    const before = gets.length;
    await save().click();
    await p.waitForTimeout(300);
    show('pending save', await pendingState());
    if (mode.endsWith('-cancel') || mode.endsWith('-again')) await p.getByRole('button', { name: /^Ləğv$/ }).last().click();
    if (mode.endsWith('-escape')) await p.keyboard.press('Escape');
    if (mode.endsWith('-outside')) await p.mouse.click(5, 5);
    await p.waitForTimeout(200);
    show('dialog open during pending', await dialogOpen(p));
    if (mode.endsWith('-again')) {
      await openDialog(false);
      show('second dialog open', await dialogOpen(p));
      show('second save', await pendingState().catch(() => 'none'));
      if (await dialogOpen(p)) await save().click().catch((e) => show('second click', String(e).slice(0, 80)));
    }
    await collect(p, mode);
    show('season GETs after save', gets.length - before);
  }
  show('POSTs', posts);
  show('after: blocks', await p.evaluate(() => (document.body.innerText.match(/[^\n]*→ açıq/g) ?? []).slice(0, 4)));
  show('after: archive', await p.evaluate(() => document.body.innerText.match(/Arxiv: \d+ bağlı sezon/g)));
} finally {
  await browser.close();
}
