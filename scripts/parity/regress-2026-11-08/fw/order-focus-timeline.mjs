// Gate FW check order round 1, app side: the same pairs of failing save gates as proto.mjs. The page's own MSW modules
// are changed before the sign-in: FARM_SETTINGS.f1.lockDate = 2026-10-31 (context «lock») or null («open»), attendance
// records on 2026-10-20 and today with 3 «Həmyəlidən gələnlər» (the default worker line is 4 of them).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-order/app.mjs [width] [lock|open] [email]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const ctx = process.argv[3] ?? 'lock';
const lockOn = ctx === 'lock' || ctx === 'role';
const email = process.argv[4] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const iso = (d) => {
  const t = new Date(Date.now() - d * 864e5);
  return new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
const TODAY = iso(0);
const LOCK = '2026-10-31';

const mod = (p, part, body, arg) =>
  p.evaluate(
    async ({ part, body, arg }) => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes(part));
      const m = await import(url);
      return new Function('m', 'arg', body)(m, arg);
    },
    { part, body, arg },
  );

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const p = await context.newPage();
  const posts = [];
  p.on('response', (r) => {
    if (r.request().method() === 'POST' && /\/work-entries$/.test(r.url())) posts.push(r.status());
  });
  await p.goto('http://localhost:5173/field-work');
  await p.getByLabel('E-poçt').waitFor();
  show(
    'lock set',
    await mod(p, '/src/mocks/fixtures.ts', 'm.FARM_SETTINGS.f1.lockDate = arg; return m.FARM_SETTINGS.f1.lockDate;', lockOn ? LOCK : null),
  );
  show(
    'attendance seeded',
    await mod(
      p,
      '/src/mocks/db.ts',
      `const db = m.db;
       for (const day of arg) {
         db.attendanceDays = db.attendanceDays.filter((a) => !(a.farmId === 'f1' && a.day === day));
         db.attendanceDays.push({ id: 'att-' + day, farmId: 'f1', day, staffIds: [],
           crews: [{ categoryId: 'wc-f1-hemyeli', gender: 'MALE', count: 3 }], note: null, status: 'CONFIRMED',
           updatedByName: 'x', updatedAt: day + 'T07:00:00.000Z', approvedByName: null, approvedAt: null });
       }
       return db.attendanceDays.filter((a) => a.farmId === 'f1' && arg.includes(a.day)).length;`,
      ['2026-10-20', TODAY],
    ),
  );
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);

  const dialog = () => p.getByRole('dialog', { name: 'Yeni əməliyyat' });
  const state = () =>
    p.evaluate(() => {
      const vis = (e) => e && e.getClientRects().length > 0;
      const toasts = [...document.querySelectorAll('[data-toaster] [role="alert"], [data-toaster] [role="status"]')].map(
        (e) => `${e.getAttribute('role')} ${getComputedStyle(e).borderInlineStartColor} «${e.innerText.replace(/\n/g, ' ').replace(/ ×$/, '')}»`,
      );
      const form = document.getElementById('work-plan');
      const first = form?.firstElementChild;
      let callout = null;
      if (first && !first.className.includes('grid') && first.tagName !== 'SECTION') {
        const r = first.getBoundingClientRect();
        callout = { text: first.innerText.slice(0, 140), top: Math.round(r.top), bottom: Math.round(r.bottom), inView: r.bottom > 0 && r.top < innerHeight };
      }
      const a = document.activeElement;
      const focus = a ? `${a.tagName} ${a.getAttribute('role') ?? ''} «${(a.innerText || a.getAttribute('aria-label') || a.value || '').slice(0, 70)}»` : null;
      const invalid = [...document.querySelectorAll('[role="dialog"] [aria-invalid="true"]')].map((e) => e.getAttribute('aria-label') || e.id || e.name);
      const msgs = [...document.querySelectorAll('[role="dialog"] [id$="-error"], [role="dialog"] p[id*="error"], [role="dialog"] .text-danger, [role="dialog"] [data-field-error]')]
        .filter(vis)
        .map((e) => e.innerText.trim())
        .filter(Boolean);
      const banner = [...document.querySelectorAll('[role="dialog"] p[role="alert"]')].filter(vis).map((e) => {
        const r = e.getBoundingClientRect();
        return `«${e.innerText.trim()}» focused=${document.activeElement === e} top=${Math.round(r.top)} bottom=${Math.round(r.bottom)}`;
      });
      return { toasts, callout, banner, focus, invalid, msgs, date: document.querySelector('[role="dialog"] input[type="date"]')?.value };
    });
  const save = async (tag) => {
    // Not a click on the toast: that closes the drawer (see toast-click.mjs). The page's own toast store is cleared.
    await mod(p, '/src/shared/ui/toast.ts', 'm.toastStore.clear(); return 0;');
    await p.waitForTimeout(200);
    const before = posts.length;
    await p.evaluate(() => {
      window.__tl = [];
      const t0 = performance.now();
      const btn = () => [...document.querySelectorAll('[role="dialog"] button')].find((x) => x.innerText.trim() === 'Yadda saxla');
      const tick = () => {
        const a = document.activeElement;
        const b = btn();
        const row = (a ? a.tagName + (a.id ? '#' + a.id.slice(0, 12) : '') : 'null') + ' btnDisabled=' + (b ? b.disabled : 'none') + ' btnConnected=' + (b ? b.isConnected : 'none');
        const last = window.__tl[window.__tl.length - 1];
        if (!last || last.row !== row) window.__tl.push({ ms: Math.round(performance.now() - t0), row });
        if (performance.now() - t0 < 1200) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await dialog().getByRole('button', { name: 'Yadda saxla' }).click();
    await p.waitForTimeout(1300);
    show(tag + ' TIMELINE', await p.evaluate(() => window.__tl));
    show(tag, { posts: posts.slice(before), open: (await dialog().count()) > 0, ...(await state()) });
  };
  const date = async (v) => {
    await dialog().getByLabel('Tarix', { exact: false }).first().fill(v);
    await p.waitForTimeout(500);
  };
  const task = async (name) => {
    await dialog().getByRole('combobox', { name: 'iş növü seçin' }).click();
    await p.getByRole('option', { name, exact: true }).first().click();
    await p.waitForTimeout(300);
  };
  const implement = async (on) => {
    const sel = dialog().getByLabel('Aqreqat', { exact: false }).first();
    const opts = await sel.locator('option').evaluateAll((o) => o.map((x) => x.value));
    await sel.selectOption(on ? opts[1] : '');
    await p.waitForTimeout(300);
  };
  const count = async (v) => {
    await dialog().getByLabel('Nəfər sayı').first().fill(v);
    await p.waitForTimeout(300);
  };

  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
  await dialog().waitFor();
  await p.waitForTimeout(1200);
  show('open', { date: await dialog().getByLabel('Tarix', { exact: false }).first().inputValue(), n: await dialog().getByLabel('Nəfər sayı').evaluateAll((e) => e.map((x) => x.value)) });

  if (ctx === 'role') {
    // Roles without piece pay: the lock pairs only.
    await task('Budama');
    await date('2026-10-25');
    await save('R1 lock alone');
    await date('2026-10-20');
    await save('R2 lock + N2');
    await date('2026-10-25');
    await implement(true);
    await save('R3 lock + implement');
    await implement(false);
    await task('Məhsul yığımı');
    await date('1990-01-01');
    await save('R4 lock + harvest before planting');
    await date('2026-11-01');
    await implement(true);
    await save('R5 implement alone (open day)');
  } else if (ctx === 'lock') {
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
    await implement(true);
    await save('L3 lock + implement without tractor');
    await implement(false);
    await dialog().getByRole('button', { name: /^İşə görə$/ }).first().click();
    await p.waitForTimeout(300);
    await save('L5 piece without rate + lock');
    await dialog().getByPlaceholder('qiymət').first().fill('0.3');
    await p.waitForTimeout(300);
    await save('L5a piece with rate 0.3 + lock');
    await dialog().getByRole('button', { name: /^Günəmuzd$/ }).first().click();
    await p.waitForTimeout(300);
    await task('Məhsul yığımı');
    await date('1990-01-01');
    await save('L4 lock + harvest before planting (1990-01-01)');
    await implement(true);
    await save('L4b lock + harvest + implement');
    await implement(false);
    await task('Budama');
    await date('2026-11-01');
    await implement(true);
    await save('L8 implement alone (2026-11-01 open, outside N2 window)');
    await date(TODAY);
    await save('L9 implement + N2 (today record 3, plan 4)');
    await implement(false);
    await save('L7 N2 alone (today, 4 > 3)');
  } else {
    await task('Məhsul yığımı');
    await date('1990-01-01');
    await save('N1 harvest before planting alone (no lock)');
    await implement(true);
    await save('N2 implement + harvest before planting');
    await implement(false);
    await date('2026-10-20');
    await save('N3 harvest on 2026-10-20 + N2 record 3, plan 4 (no lock)');
  }
} finally {
  await browser.close();
}
