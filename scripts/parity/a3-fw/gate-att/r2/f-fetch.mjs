// Gate FW-08 round 2 F (app only): the per-day read added for G-5 and what reads it.
// F1 a slow per-day read (1.5 s) while the user ticks a name and types a note on 2026-10-25 (seed: 1 staff, 3 + 2);
// F2 approve the seeded pending 2026-10-26 from the red banner (G-4) and what the dialog shows after it;
// F3 «Ləğv et» on 2026-10-25 and reopen (G-9 + G-5);
// F4 a 409 after the per-day read: today-2 is saved, then the window list is patched to leave it out (a stale list),
//    the PUT answers 409 once; reopen after the 409 and save again (updatedAt sent each time).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/a3-fw/gate-att/r2/f-fetch.mjs [width]
import { card, chromium, clearToasts, iso, openDialog, openTab, saveBtn, setDate, show, toasts, typeNote } from '../lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const brief = async (p) => {
  const c = await card(p);
  return c && { date: c.date.value, banner: c.banner?.text ?? null, approve: Boolean(c.approve), staff: c.staffLabel, summary: c.summary, counts: c.counts, note: c.note, save: c.save.backgroundColor };
};

try {
  const p = await openTab(browser, 'app', width);
  const puts = [];
  await p.exposeFunction('__put', (s) => puts.push(s));
  await p.evaluate(() => {
    const real = window.fetch;
    window.__realFetch = real;
    window.__mode = { slow: false, strip: '', conflict: 0 };
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = init?.method ?? (typeof input === 'string' ? 'GET' : input.method);
      const m = window.__mode;
      if (method === 'PUT' && /attendance-days/.test(url)) {
        window.__put(String(init?.body ?? ''));
        if (m.conflict > 0) {
          m.conflict -= 1;
          return new Response(JSON.stringify({ error: { code: 'STALE_UPDATE', message: 'The day was changed meanwhile', requestId: 'x' } }), { status: 409, headers: { 'Content-Type': 'application/json' } });
        }
      }
      if (method === 'GET' && /attendance-days\?/.test(url)) {
        const q = new URL(url, location.href).searchParams;
        const single = q.get('from') && q.get('from') === q.get('to');
        if (single && m.slow) await new Promise((r) => setTimeout(r, 1500));
        if (!single && m.strip && !q.get('status')) {
          const res = await real(input, init);
          const body = await res.clone().json();
          const strip = (o) => {
            if (Array.isArray(o)) return o.filter((x) => !(x && x.day === m.strip)).map(strip);
            if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, strip(v)]));
            return o;
          };
          return new Response(JSON.stringify(strip(body)), { status: res.status, headers: res.headers });
        }
      }
      return real(input, init);
    };
  });

  await openDialog(p);
  // F1
  await p.evaluate(() => { window.__mode.slow = true; });
  const d = p.locator('input[type="date"]').first();
  await d.fill('2026-10-25');
  await d.dispatchEvent('change');
  await p.getByRole('button', { name: /^Hamısını seç$/ }).click();
  await p.getByPlaceholder('qeyd (istəyə bağlı)').fill('n1');
  show('F1a before the slow read lands', await brief(p));
  await p.waitForTimeout(2200);
  show('F1b after the slow read', await brief(p));
  await p.evaluate(() => { window.__mode.slow = false; });
  // F2
  await setDate(p, '2026-10-26');
  show('F2a pending outside the window', await brief(p));
  await clearToasts(p);
  await p.getByRole('button', { name: /^Təsdiqlə$/ }).click();
  await p.waitForTimeout(1200);
  show('F2b after approve', { toasts: await toasts(p), card: await brief(p) });
  show('F2c badge', await p.evaluate(() => [...document.querySelectorAll('span')].map((s) => s.innerText.trim()).filter((t) => /təsdiq gözləyir/.test(t))));
  // F3
  await setDate(p, '2026-10-25');
  await p.getByRole('button', { name: /^Ləğv et$/ }).last().click();
  await p.waitForTimeout(300);
  await openDialog(p);
  await p.waitForTimeout(500);
  show('F3 reopen after Ləğv et on 2026-10-25', await brief(p));
  // F4
  // The strip is on before the save: the save's invalidation refetches the window list without today-2.
  await p.evaluate((day) => { window.__mode.strip = day; }, iso(-2));
  await setDate(p, iso(-2));
  await p.getByRole('button', { name: /^Hamısını seç$/ }).click();
  await clearToasts(p);
  await saveBtn(p).click();
  await p.waitForTimeout(900);
  show('F4a save today-2', { toasts: await toasts(p), open: Boolean(await card(p)), put: puts.at(-1) });
  await p.evaluate(() => { window.__mode.conflict = 1; });
  await p.waitForTimeout(600);
  await openDialog(p);
  await p.waitForTimeout(600);
  show('F4b reopen (window list without today-2)', await brief(p));
  await typeNote(p, 'k1');
  await clearToasts(p);
  await saveBtn(p).click();
  await p.waitForTimeout(1000);
  show('F4c save → 409', { toasts: await toasts(p), open: Boolean(await card(p)), put: puts.at(-1) });
  if (!(await card(p))) await openDialog(p);
  await p.waitForTimeout(600);
  show('F4d reopen after 409', await brief(p));
  await typeNote(p, 'k2');
  await clearToasts(p);
  await saveBtn(p).click();
  await p.waitForTimeout(1000);
  show('F4e save again', { toasts: await toasts(p), open: Boolean(await card(p)), put: puts.at(-1) });
} catch (e) {
  console.error(e);
} finally {
  await browser.close();
}
