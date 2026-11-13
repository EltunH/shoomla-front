// S3 B14a (B-26): the app's sort finder when its read is slow or fails, one width. The page's own fetch is wrapped,
// because the MSW worker answers before a Playwright route would. Steps: (1) slow sorts read: skeleton; (2) failed
// sorts read: error in the panel, page usable, retry recovers; (3) failed hits read: chips stay, retry recovers;
// (4) close on a failed read and reopen: reads again; (5) a failed pick, another pick, the first pick again.
// Usage: node finder-app-fail.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();

/** `plan`: per finder request, in order: 'fail', a delay in ms, or nothing (pass through). */
const plan = (p, steps) => p.evaluate((steps) => {
  window.__plan = steps;
  if (window.__wrapped) return;
  window.__wrapped = true;
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    if (/variety-finder/.test(url)) {
      const step = window.__plan.shift();
      if (step === 'fail') return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'down' } }), { status: 500, headers: { 'Content-Type': 'application/json' } });
      if (typeof step === 'number') await new Promise((resolve) => setTimeout(resolve, step));
    }
    return real(input, init);
  };
}, steps);
const state = (p) => p.evaluate(() => {
  const s = document.querySelector('#land-sort-finder');
  if (!s) return 'no panel';
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const alert = s.querySelector('[role=alert]');
  const status = s.querySelector('[role=status]');
  return {
    panel: box(s),
    chips: [...s.querySelectorAll('button[aria-pressed]')].map((b) => b.innerText.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(', '),
    skeleton: status ? box(status) : null,
    alert: alert ? `${box(alert)} «${alert.innerText.trim().replace(/\n+/g, ' | ')}»` : null,
    hits: [...s.querySelectorAll('li')].map((li) => li.innerText.trim().replace(/\n+/g, ' | ')),
    noHit: /tapılmadı/.test(s.innerText),
    table: !!document.querySelector('main [role=table], main ul'),
    scroll: `${document.documentElement.scrollWidth} / ${window.innerWidth}`,
  };
});
const filtr = (p) => p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first();
const chip = (p, name) => p.locator('#land-sort-finder button[aria-pressed]').filter({ hasText: new RegExp(`^${name}$`) });
const retry = (p) => p.locator('#land-sort-finder [role=alert] button');

try {
  const p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(1500);

  await plan(p, [1500]);
  await filtr(p).click();
  await p.waitForTimeout(300);
  show('1 slow sorts read', await state(p));
  await p.waitForTimeout(1800);
  show('1 after it answers', await state(p));
  await p.reload();
  await p.waitForTimeout(2000);

  await plan(p, ['fail']);
  await filtr(p).click();
  await p.waitForTimeout(800);
  show('2 failed sorts read', await state(p));
  show('2 «Filtr» enabled', await filtr(p).isEnabled());
  await retry(p).click();
  await p.waitForTimeout(800);
  show('2 after retry', await state(p));

  await plan(p, ['fail']);
  await chip(p, 'Fuji').click();
  await p.waitForTimeout(800);
  show('3 failed hits read', await state(p));
  await retry(p).click();
  await p.waitForTimeout(800);
  show('3 after retry', await state(p));

  await plan(p, ['fail']);
  await chip(p, 'Gala').click();
  await p.waitForTimeout(800);
  show('5 failed «Gala»', await state(p));
  await chip(p, 'Fuji').click();
  await p.waitForTimeout(800);
  show('5 «Fuji» again (cached)', await state(p));
  await chip(p, 'Gala').click();
  await p.waitForTimeout(800);
  show('5 «Gala» again (reads again)', await state(p));
  await p.reload();
  await p.waitForTimeout(2000);

  await plan(p, ['fail']);
  await filtr(p).click();
  await p.waitForTimeout(800);
  show('4 failed sorts read', (await state(p)).alert !== null);
  await filtr(p).click();
  await p.waitForTimeout(300);
  show('4 closed', await state(p));
  await filtr(p).click();
  await p.waitForTimeout(800);
  show('4 reopened', await state(p));
} finally {
  await browser.close();
}
