// Gate FW-08 S5 (prototype only, owner data with a seed change): pending days (in the window and older than it) for
// the Sahib, «Təsdiqlə» beside the red banner, the pending banner while editing, approve; then a period lock on f1
// at today (untouched save and an edited save).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate-att/s5-proto-states.mjs [width]
import { card, chromium, clearToasts, iso, openDialog, openTab, saveBtn, setDate, show, toasts, typeNote } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const dmy = (d) => d.split('-').reverse().join('.');
const pend = (date) => ({ id: `attG${date}`, date, farm: 'f1', staff: ['Elnur Məmmədov'], gm: [], note: '', who: 'Rəşad Hüseynov', when: `${dmy(date)} 10:00`, pending: 1 });

try {
  const p = await openTab(browser, 'proto', width, {
    mutate: (u) => {
      u.userAttendance = [pend(iso(-1)), pend(iso(-6)), ...(u.userAttendance ?? [])];
    },
  });
  await openDialog(p);
  await setDate(p, iso(-1));
  show('P1 pending in window', await card(p));
  await typeNote(p, 'x');
  show('P2 pending + note', await card(p));
  await clearToasts(p);
  await p.getByRole('button', { name: /^Təsdiqlə$/ }).click();
  await p.waitForTimeout(700);
  show('P3 approved', { toasts: await toasts(p), card: await card(p) });
  await setDate(p, iso(-6));
  show('P4 pending outside window', await card(p));
  await clearToasts(p);
  const ap = p.getByRole('button', { name: /^Təsdiqlə$/ });
  if (await ap.count()) {
    await ap.click();
    await p.waitForTimeout(700);
    show('P5 approve outside window', { toasts: await toasts(p), card: await card(p) });
  }
  await browser.close();

  // Period lock at today on f1.
  const b2 = await chromium.launch();
  const q = await openTab(b2, 'proto', width, { mutate: (u) => { u.cfgLockByFarm = { ...(u.cfgLockByFarm ?? {}), f1: iso(0) }; } });
  await openDialog(q);
  await clearToasts(q);
  await saveBtn(q).click();
  await q.waitForTimeout(600);
  show('L1 locked, untouched save', { toasts: await toasts(q), card: await card(q) });
  await typeNote(q, 'kilid');
  await clearToasts(q);
  await saveBtn(q).click();
  await q.waitForTimeout(600);
  show('L2 locked, note save', { toasts: await toasts(q), save: (await card(q))?.save?.backgroundColor });
  await setDate(q, iso(1));
  await clearToasts(q);
  await saveBtn(q).click();
  await q.waitForTimeout(600);
  show('L3 locked, tomorrow save', { toasts: await toasts(q) });
  await b2.close();
} catch (e) {
  console.error(e);
  process.exit(1);
}
