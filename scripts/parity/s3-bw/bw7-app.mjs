// Group BW slice BW7 (docs/inventory/drafts/bw7-all-farms-finance.md A-1 .. A-23; owner OQ-2 c, Q478 a, Q479 a):
// Maliyyə under «Bütün bağlar» is view only. Measured on http://localhost:5173 (dev server: npx vite). Per width:
// teskilat@ under «Bütün bağlar» on every sub-tab (the write controls still visible, the notice text and box, page
// overflow), a load card and a lot card, the lock dialog; the notice box of Materiallar and Bağlar & Torpaq at the same
// width; then teskilat@ on «Sezon Bağı» (the writes back); bos@ (one empty farm), muhasib@, menecer@ (wage «Ödə»),
// baxis@ (role banner, no notice) under «Bütün bağlar».
// Usage: node scripts/parity/s3-bw/bw7-app.mjs [width] > scripts/parity/s3-bw/out/bw7-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const TABS = ['income', 'opex', 'cash', 'cost-price', 'capex', 'shipments', 'storage-lots', 'write-offs'];
// Labels of the Maliyyə write controls (az): header primaries, kassa, balances, voids, value, close / reopen, lock.
const WRITE =
  /^(\+ ?)?(Yeni|Kassa əməliyyatı|Kassanı say|Qaytar|Təsdiqlə|Ödə$|Ödəniş al$|İlkin qalıq|Maaş hesabla|Dəyiş$|Xərc əlavə et|Yekunlaşdır|Yenidən aç|Tarixi düzəlt|₼ dəyər|Saxla$)|ləğv et|— sil$/i;

/** Reload with another farm scope (the mock database reseeds; the session survives through the refresh cookie). */
const setFarm = async (p, selection, path) => {
  await p.evaluate(
    (s) => localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: s }, version: 1 })),
    selection,
  );
  await p.goto(`http://localhost:5173${path}`);
  await p.waitForLoadState('networkidle');
  await wait(p, 1000);
};
/** Client-side tab change (keeps the page and its mock database). */
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1200);
};
const state = (p, scope = 'main') =>
  p.evaluate(
    ({ src, scope }) => {
      const re = new RegExp(src, 'i');
      const root = scope === 'dialog' ? [...document.querySelectorAll('[role=dialog]')].at(-1) : document.querySelector('main');
      if (!root) return null;
      const visible = (e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
      const writes = {};
      for (const b of root.querySelectorAll('button')) {
        if (!visible(b)) continue;
        const label = (b.innerText.trim() || b.getAttribute('aria-label') || b.title || '').replace(/\s+/g, ' ');
        const aria = b.getAttribute('aria-label') ?? '';
        if (!re.test(label) && !re.test(aria)) continue;
        const key = `${label.slice(0, 34)}${b.disabled ? ' (disabled)' : ''}`;
        writes[key] = (writes[key] ?? 0) + 1;
      }
      const inputs = [...root.querySelectorAll('input:not([type=hidden]):not([type=search])')].filter(
        (i) => visible(i) && !i.disabled && !/axtar/i.test(i.placeholder),
      ).length;
      const callouts = [...root.querySelectorAll('.rounded-callout')].map((c) => {
        const r = c.getBoundingClientRect();
        const s = getComputedStyle(c);
        return `${c.innerText.trim().slice(0, 90)} | ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize} ${s.backgroundColor} ${s.color}`;
      });
      return {
        writes,
        enabledInputs: inputs,
        callouts,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    },
    { src: WRITE.source, scope },
  );

async function everyTab(p, who) {
  for (const tab of TABS) {
    await step(`${who} ${tab}`, async () => {
      await go(p, `/finance?tab=${tab}`);
      show(`${who} ${tab}`, await state(p));
    });
  }
}

try {
  // ---- teskilat@: «Bütün bağlar» (A-1 .. A-15, A-17, A-23), then one farm (A-3, A-22) ----
  const p = await openApp(browser, '/finance', width, 900, 'teskilat@shoomla.az');
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await setFarm(p, 'all', '/finance');
  await everyTab(p, 'teskilat all');
  await step('teskilat all load card', async () => {
    await go(p, '/finance?tab=shipments');
    await p.locator('main tbody tr, main li').first().locator('button').first().click();
    await wait(p, 1200);
    show('teskilat all load card', await state(p, 'dialog'));
    await p.keyboard.press('Escape');
    await wait(p, 500);
  });
  await step('teskilat all lot card', async () => {
    await go(p, '/finance?tab=storage-lots');
    await p.locator('main tbody tr, main li').first().locator('button').first().click();
    await wait(p, 1200);
    show('teskilat all lot card', await state(p, 'dialog'));
    await p.keyboard.press('Escape');
    await wait(p, 500);
  });
  await step('teskilat all lock dialog', async () => {
    await go(p, '/finance');
    await p.getByRole('button', { name: /^Kilid|Dövr kilidi/ }).first().click();
    await wait(p, 1000);
    const d = await p.evaluate(() => {
      const x = [...document.querySelectorAll('[role=dialog]')].at(-1);
      if (!x) return null;
      const r = x.getBoundingClientRect();
      return {
        box: `${Math.round(r.width)}x${Math.round(r.height)}`,
        dateInputs: x.querySelectorAll('input[type=date]').length,
        buttons: [...x.querySelectorAll('button')].map((b) => b.innerText.trim()).filter(Boolean),
        text: x.innerText.replace(/\s+/g, ' ').slice(0, 600),
      };
    });
    show('teskilat all lock dialog', d);
    await p.keyboard.press('Escape');
    await wait(p, 500);
  });
  await step('notice boxes of land and materials', async () => {
    await go(p, '/materials');
    show('materials all callouts', (await state(p)).callouts);
    await go(p, '/orchards');
    show('land all callouts', (await state(p)).callouts);
  });
  await setFarm(p, 'f4', '/finance');
  await everyTab(p, 'teskilat Sezon');
  show('console errors (teskilat)', errors);
  await p.context().close();

  // ---- bos@ (A-21), muhasib@ (A-19), menecer@ (A-18), baxis@ (A-20) under «Bütün bağlar» ----
  for (const [email, tabs] of [
    ['bos@shoomla.az', TABS],
    ['muhasib@shoomla.az', ['income', 'cash', 'opex']],
    ['menecer@shoomla.az', ['cash', 'opex']],
    ['baxis@shoomla.az', ['income', 'cash']],
  ]) {
    const who = `${email.split('@')[0]} all`;
    await step(who, async () => {
      const q = await openApp(browser, '/finance', width, 900, email);
      await setFarm(q, 'all', '/finance');
      for (const tab of tabs) {
        await go(q, `/finance?tab=${tab}`);
        show(`${who} ${tab}`, await state(q));
      }
      if (email.startsWith('bos')) {
        await q.getByRole('button', { name: /^Kilid|Dövr kilidi/ }).first().click();
        await wait(q, 1000);
        show(`${who} lock dialog`, await q.evaluate(() => {
          const x = [...document.querySelectorAll('[role=dialog]')].at(-1);
          return x ? { dateInputs: x.querySelectorAll('input[type=date]').length, buttons: [...x.querySelectorAll('button')].map((b) => b.innerText.trim()).filter(Boolean) } : null;
        }));
      }
      await q.context().close();
    });
  }
} finally {
  await browser.close();
}
