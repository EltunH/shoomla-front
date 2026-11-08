// Gate FW check order round 1, prototype side: which toast «Yadda saxla» gives when two save gates fail at once
// (P:14154-14184). Owner data + cfgLockByFarm.f1 = 2026-10-31 (context «lock») or none (context «open»), attendance
// records on 2026-10-20 and today (3 «Həmyəlidən gələnlər» each; the default worker line is 4 of them).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/gate-order/proto.mjs [width] [lock|open]
import { openProto } from '../../a3-sz/gate-s1/lib.mjs';
import { chromium, protoNav } from '../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const ctx = process.argv[3] ?? 'lock';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const iso = (d) => {
  const t = new Date(Date.now() - d * 864e5);
  return new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
const dmy = (s) => s.split('-').reverse().join('.');
const TODAY = iso(0);
const LOCK = '2026-10-31';
const rec = (date) => ({
  id: 'att-' + date, date, farm: 'f1', staff: [], gm: [{ cat: 'Həmyəlidən gələnlər', gender: 'Kişi', count: 3 }],
  note: '', who: 'Elçin Şəfa', when: dmy(date) + ' 07:00',
});

const browser = await chromium.launch();
try {
  const p = await openProto(browser, width, {
    noNav: true,
    mutate: (u) => {
      u.userAttendance.push(rec('2026-10-20'), rec(TODAY));
      if (ctx === 'lock') u.cfgLockByFarm = { ...(u.cfgLockByFarm || {}), f1: LOCK };
    },
  });
  await protoNav(p, width, 'Sahə işləri');
  const toasts = () =>
    p.evaluate(() =>
      [...document.querySelectorAll('[role="alert"], [role="status"]')]
        .filter((d) => d.style.borderLeft || getComputedStyle(d).borderLeftWidth === '4px')
        .map((d) => `${d.getAttribute('role')} ${getComputedStyle(d).borderLeftColor} «${d.innerText.replace(/\n/g, ' ').replace(/ ×$/, '').replace(/^! |^✓ /, '')}»`),
    );
  const clear = async () => {
    await p.evaluate(() => [...document.querySelectorAll('[role="alert"], [role="status"]')].filter((d) => getComputedStyle(d).borderLeftWidth === '4px').forEach((d) => d.click()));
    await p.waitForTimeout(1700); // past the 1.5 s same-text guard
  };
  const save = async (tag) => {
    await clear();
    await p.locator('.agri-drawer-body + div button').last().click();
    await p.waitForTimeout(500);
    const st = await p.evaluate(() => {
      const d = document.querySelector('.agri-drawer-body input[type="date"]');
      const sels = [...document.querySelectorAll('.agri-drawer-body select')].map((s) => s.options[s.selectedIndex]?.text);
      return { date: d?.value, selects: sels, drawerOpen: Boolean(document.querySelector('.agri-drawer-body')) };
    });
    show(tag, { toasts: await toasts(), ...st });
  };
  const date = (v) => p.locator('.agri-drawer-body input[type="date"]').first().fill(v);
  const task = async (name) => {
    await p.getByPlaceholder('iş növü axtar…').first().click();
    await p.waitForTimeout(300);
    await p.locator('[data-selbox] div[style*="absolute"] div', { hasText: new RegExp(`^${name}$`) }).first().click();
    await p.waitForTimeout(300);
  };
  const aqr = async (on) => {
    const sel = p.locator('.agri-drawer-body select', { has: p.locator('option', { hasText: '— aqreqat yoxdur' }) });
    const opts = await sel.locator('option').evaluateAll((o) => o.map((x) => x.value));
    await sel.selectOption(on ? opts[1] : '');
    await p.waitForTimeout(200);
  };
  const count = (v) => p.locator('.agri-drawer-body input[type="number"]').first().fill(v);

  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
  await p.waitForTimeout(800);
  show('open', await p.evaluate(() => ({ date: document.querySelector('.agri-drawer-body input[type="date"]')?.value, n: [...document.querySelectorAll('.agri-drawer-body input[type="number"]')].map((e) => e.value) })));

  if (ctx === 'lock') {
    await date('2026-10-25');
    await save('L6a no task + lock (2026-10-25)');
    await task('Budama');
    await count('0');
    await save('L6b crew 0 + lock');
    await count('4');
    await save('L1 lock alone (2026-10-25, Budama, 4)');
    await date('2026-10-20');
    await save('L2 lock + N2 (2026-10-20 record 3, plan 4)');
    await date('2026-10-25');
    await aqr(true);
    await save('L3 lock + aqreqat without tractor');
    await aqr(false);
    await p.getByRole('button', { name: /^İşə görə$/ }).first().click();
    await p.waitForTimeout(300);
    await save('L5a piece, remembered rate 0.3 kept + lock');
    // Owner data remembers Budama 0.3 ₼/ağac: clear it to make the piece gate fail.
    const rate = p.locator('.agri-drawer-body input').filter({ has: p.locator('xpath=self::*[@value="0.3"]') });
    show('L5 rate inputs', await p.locator('.agri-drawer-body input').evaluateAll((els) => els.map((e) => `${e.type}:${e.placeholder}:${e.value}`)));
    await p.locator('.agri-drawer-body input').evaluateAll(() => 0);
    const all = p.locator('.agri-drawer-body input');
    const n = await all.count();
    for (let i = 0; i < n; i += 1) if ((await all.nth(i).inputValue()) === '0.3') await all.nth(i).fill('');
    await p.waitForTimeout(300);
    await save('L5 piece without rate + lock');
    void rate;
    await p.getByRole('button', { name: /^Günəmuzd$/ }).first().click();
    await p.waitForTimeout(300);
    await task('Məhsul yığımı');
    await date('1990-01-01');
    await save('L4 lock + harvest before planting (1990-01-01)');
    await aqr(true);
    await save('L4b lock + harvest + aqreqat');
    await aqr(false);
    await task('Budama');
    await date('2026-11-01');
    await aqr(true);
    await save('L8 aqreqat alone (2026-11-01 open, outside N2 window)');
    await date(TODAY);
    await save('L9 aqreqat + N2 (today record 3, plan 4)');
    await aqr(false);
    await save('L7 N2 alone (today, 4 > 3)');
  } else {
    await task('Məhsul yığımı');
    await date('1990-01-01');
    await save('N1 harvest before planting alone (no lock)');
    await aqr(true);
    await save('N2 aqreqat + harvest before planting');
    await aqr(false);
    await date('2026-10-20');
    await save('N3 harvest on 2026-10-20 + N2 record 3, plan 4 (no lock)');
  }
} finally {
  await browser.close();
}
