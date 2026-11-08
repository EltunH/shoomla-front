// Gate FW-08 S4: double click on a green «Saxla» (writes, toasts), Escape and a click outside with an edit, and on the
// app a failed PUT (500, 423 R-52 lock, network) through a patched fetch.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate-att/s4-edges.mjs [proto|app] [width]
import { card, chromium, clearToasts, openDialog, openTab, saveBtn, show, toasts, typeNote } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();

try {
  const p = await openTab(browser, side, width);
  const puts = [];
  p.on('request', (r) => {
    if (r.method() === 'PUT' && /attendance-days/.test(r.url())) puts.push(r.url().split('/v1/')[1]);
  });
  // Escape with an edit.
  await openDialog(p);
  await typeNote(p, 'esc');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  show('E1 Escape with a note', { open: Boolean(await card(p)) });
  if (!(await card(p))) await openDialog(p);
  await typeNote(p, 'out');
  await p.mouse.click(8, 450);
  await p.waitForTimeout(400);
  show('E2 click outside with a note', { open: Boolean(await card(p)) });
  if (!(await card(p))) await openDialog(p);
  // Double click on a green «Saxla».
  await p.getByRole('button', { name: /^Hamısını seç$/ }).click();
  await p.waitForTimeout(200);
  await clearToasts(p);
  await saveBtn(p).dblclick();
  await p.waitForTimeout(1200);
  show('E3 double click', { open: Boolean(await card(p)), toasts: await toasts(p), puts: [...puts] });
  if (side === 'app') {
    for (const [tag, mode] of [['E4 500', 500], ['E5 423 lock', 423], ['E6 network', 0]]) {
      await clearToasts(p);
      await p.evaluate((mode) => {
        const real = window.__realFetch ?? window.fetch;
        window.__realFetch = real;
        window.fetch = (input, init) => {
          const url = typeof input === 'string' ? input : input.url;
          if ((init?.method ?? input.method) === 'PUT' && /attendance-days/.test(url)) {
            if (mode === 0) return Promise.reject(new TypeError('Failed to fetch'));
            const body =
              mode === 423
                ? { error: { code: 'LOCKED', message: 'Period is locked', requestId: 'x', rule: 'R-52', details: { farmId: 'f1', lockDate: '2026-11-07', field: 'day', date: '2026-11-08' } } }
                : { error: { code: 'INTERNAL', message: 'boom', requestId: 'x' } };
            return Promise.resolve(new Response(JSON.stringify(body), { status: mode, headers: { 'Content-Type': 'application/json' } }));
          }
          return real(input, init);
        };
      }, mode);
      if (!(await card(p))) await openDialog(p);
      await typeNote(p, `fail ${mode}`);
      await saveBtn(p).click();
      await p.waitForTimeout(900);
      const c = await card(p);
      show(tag, { open: Boolean(c), toasts: await toasts(p), save: c?.save ?? null, note: c?.note ?? null });
    }
  }
} finally {
  await browser.close();
}
