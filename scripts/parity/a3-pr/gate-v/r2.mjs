// Gate A3-PR V round 2 (app): the round-1 fixes and the controls that read the changed data.
// R1 404 / 409: the list is read again after the DELETE (GET requests after it), no toast, closed.
// R2 500: the dialog stays and keeps the reason. R3 slow answer: Escape and «İmtina» while the request runs.
// R4 a move line and a rowless loss (card response rewritten in window.fetch): which buttons they get.
// R5 coarse pointer: heights of «Yenidən əkin» and the trash on the same line.
// Usage: node scripts/parity/a3-pr/gate-v/r2.mjs [width]
import { chromium } from '@playwright/test';
import { openSide, measure, toasts, setVal, show, TRASH } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const REASON = 'input[placeholder^="məs. say səhv"]';

/** window.fetch override for the loss DELETE: status (204 = pass through) after delay ms. */
const fakeDelete = (p, status, delay) =>
  p.evaluate(([status, delay]) => {
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method)).toUpperCase();
      if (!/\/losses\/[^/]+$/.test(url.split('?')[0]) || method !== 'DELETE') return real(input, init);
      if (delay) await new Promise((r) => setTimeout(r, delay));
      if (status === 204) return real(input, init);
      const code = status === 404 ? 'NOT_FOUND' : status === 409 ? 'STALE_UPDATE' : 'INTERNAL';
      return new Response(JSON.stringify({ error: { code, message: 'x', requestId: 'g' } }), {
        status,
        headers: { 'content-type': 'application/json' },
      });
    };
  }, [status, delay]);

try {
  for (const status of [404, 409]) {
    const { p, entry } = await openSide(browser, 'app', width);
    await fakeDelete(p, status, 0);
    const log = [];
    p.on('request', (r) => {
      if (r.url().includes('/v1/')) log.push(`${r.method()} ${r.url().replace(/^.*\/v1/, '').split('?')[0]}`);
    });
    await entry(0).click();
    await p.waitForTimeout(400);
    await setVal(p.locator(REASON), 'say səhv yazılıb');
    await p.getByRole('button', { name: /^Ləğv et$/ }).click();
    await p.waitForTimeout(1500);
    const at = log.findIndex((l) => l.startsWith('DELETE'));
    show(`R1 ${status}`, { open: Boolean(await measure(p)), toasts: await toasts(p), afterDelete: log.slice(at + 1) });
    await p.context().close();
  }

  {
    const { p, entry } = await openSide(browser, 'app', width);
    await fakeDelete(p, 500, 0);
    await entry(0).click();
    await p.waitForTimeout(400);
    await setVal(p.locator(REASON), 'say səhv yazılıb');
    await p.getByRole('button', { name: /^Ləğv et$/ }).click();
    await p.waitForTimeout(800);
    show('R2 500', { open: Boolean(await measure(p)), toasts: await toasts(p), reason: await p.locator(REASON).inputValue() });
    await p.context().close();
  }

  for (const how of ['Escape', 'İmtina']) {
    const { p, entry } = await openSide(browser, 'app', width);
    await fakeDelete(p, 204, 2500);
    await entry(0).click();
    await p.waitForTimeout(400);
    await setVal(p.locator(REASON), 'say səhv yazılıb');
    await p.getByRole('button', { name: /^Ləğv et$/ }).click();
    await p.waitForTimeout(300);
    // Since the closeout G-9 fix «İmtina» is disabled while the void runs: report that instead of clicking it
    // (regression pass 2026-11-08: the click timed out on the disabled button).
    let cancelDisabled = null;
    if (how === 'Escape') await p.keyboard.press('Escape');
    else cancelDisabled = await p.getByRole('button', { name: /^İmtina$/ }).isDisabled();
    await p.waitForTimeout(300);
    const mid = Boolean(await measure(p));
    await p.waitForTimeout(3000);
    show(`R3 slow + ${how} while pending`, {
      cancelDisabled,
      openRightAfter: mid,
      openEnd: Boolean(await measure(p)),
      toasts: await toasts(p),
      trash: await p.locator(`button[title="${TRASH}"]`).count(),
    });
    await p.context().close();
  }

  {
    const { p } = await openSide(browser, 'app', width);
    // Rewrite every planting card answer from the next load on: Fuji's loss becomes a move, Rozblov's loss loses its rows.
    await p.addInitScript(() => {
      const real = window.fetch;
      window.fetch = async (input, init) => {
        const res = await real(input, init);
        const url = typeof input === 'string' ? input : input.url;
        const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method)).toUpperCase();
        if (method !== 'GET' || !/\/v1\/plantings\/[^/]+$/.test(url.split('?')[0])) return res;
        const body = await res.clone().json().catch(() => null);
        if (!body || !Array.isArray(body.data?.losses)) return res;
        for (const l of body.data.losses) {
          if (l.id === 'ls-e2-1') l.movedToParcelId = 'f1k2';
          else { l.fromRow = null; l.toRow = null; }
        }
        return new Response(JSON.stringify(body), { status: res.status, headers: res.headers });
      };
    });
    await p.reload();
    await p.waitForTimeout(2500);
    show(
      'R4 lines',
      await p.evaluate((t) => [...document.querySelectorAll('li')]
        .filter((li) => /ağac · /.test(li.innerText) && !li.querySelector('li'))
        .map((li) => `${li.innerText.replace(/\s+/g, ' ')} | trash ${li.querySelectorAll(`button[title="${t}"]`).length}`), TRASH),
    );
    await p.context().close();
  }

  {
    const real = browser;
    const touch = { newContext: (o) => real.newContext({ ...o, hasTouch: true, isMobile: true }) };
    const { p } = await openSide(touch, 'app', 390);
    show(
      'R5 coarse line buttons',
      await p.evaluate(() => [...document.querySelectorAll('li')]
        .filter((li) => /ağac · /.test(li.innerText) && !li.querySelector('li'))
        .map((li) => [...li.querySelectorAll('button')].map((b) => `${(b.innerText || 'trash').trim()} ${Math.round(b.getBoundingClientRect().height)}`).join(', '))),
    );
    await p.context().close();
  }
} finally {
  await browser.close();
}
