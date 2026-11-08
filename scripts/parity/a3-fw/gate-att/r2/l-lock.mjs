// Gate FW-08 round 2 L: the period-lock check that now runs first (G-11), with a lock date in the past. Prototype:
// owner data + cfgLockByFarm.f1 = <lock>; app: GET /farm-settings answers lockDate = <lock> (patched fetch, reload).
// Steps: today untouched, the lock day untouched / ticked, the day after the lock, a day before it, today with a note.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs
//   scripts/parity/a3-fw/gate-att/r2/l-lock.mjs [proto|app] [width] [lock ISO]
import { card, chromium, clearToasts, iso, openDialog, openTab, saveBtn, setDate, show, toasts, typeNote } from '../lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const lock = process.argv[4] ?? '2026-10-31';
const plus = (d, n) => {
  const x = new Date(`${d}T12:00:00`);
  x.setDate(x.getDate() + n);
  return x.toISOString().slice(0, 10);
};
const browser = await chromium.launch();

const click = async (p, tag) => {
  await clearToasts(p);
  await p.waitForTimeout(150);
  await saveBtn(p).click();
  await p.waitForTimeout(800);
  const c = await card(p);
  show(tag, { date: c?.date?.value ?? null, banner: c?.banner?.text ?? null, save: c?.save?.backgroundColor ?? null, toasts: await toasts(p), open: Boolean(c) });
};

try {
  let p;
  if (side === 'proto') {
    p = await openTab(browser, 'proto', width, { mutate: (u) => { u.cfgLockByFarm = { ...(u.cfgLockByFarm ?? {}), f1: lock }; } });
  } else {
    p = await openTab(browser, 'app', width);
    await p.addInitScript((lockDate) => {
      const real = window.fetch;
      window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        const res = await real(input, init);
        if (!/\/farm-settings\?/.test(url)) return res;
        const body = await res.clone().json();
        const walk = (o) => {
          if (!o || typeof o !== 'object') return;
          if ('lockDate' in o) o.lockDate = lockDate;
          Object.values(o).forEach(walk);
        };
        walk(body);
        return new Response(JSON.stringify(body), { status: res.status, headers: res.headers });
      };
    }, lock);
    await p.reload();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(900);
    await p.getByRole('button', { name: /Davamiyyət tabeli/ }).first().click();
    await p.waitForTimeout(600);
  }
  await openDialog(p);
  await click(p, `L1 today untouched (lock ${lock})`);
  await setDate(p, lock);
  await click(p, 'L2 lock day untouched');
  await p.getByRole('button', { name: /^Hamısını seç$/ }).click();
  await click(p, 'L3 lock day ticked');
  await setDate(p, plus(lock, 1));
  await click(p, 'L4 lock day + 1 untouched');
  await setDate(p, plus(lock, -1));
  await click(p, 'L5 lock day - 1 untouched');
  await setDate(p, iso(0));
  await typeNote(p, 'kilid sonrası');
  await click(p, 'L6 today with a note');
} catch (e) {
  console.error(e);
} finally {
  await browser.close();
}
