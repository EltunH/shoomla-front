// Group BW slice BW4 (docs/inventory/drafts/bw4-manager-defaults.md M-1 .. M-20; owner Q340 b, W8-26, Q468 a .. Q470 a):
// the Manager does not write the farm settings, the salary amount or the pay day by default. Measured on
// http://localhost:5173 (dev server: npx vite). Per width and login (menecer@, sahib@, muhasib@): Reyestr ›
// Tənzimləmələr on Quba (callout text and box, inputs, pressed chips, salary start text) and in «Bütün bağlar»; the land
// list terminology row (buttons or text); İşçilər › edit Elşən Quliyev (monthly), Kamran Əliyev (driver, DAILY), Tural
// Həsənov (driver, MONTHLY, Şamaxı): every field's value / disabled state / hint, the pay-mode options; the Manager's
// position-only save (the PATCH body) and a back-dated leave day on the status switch (the refusal under the field).
// Usage: node scripts/parity/s3-bw/bw4-app.mjs [width] > scripts/parity/s3-bw/out/bw4-app-<width>.txt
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
const box = (el) => {
  const b = el.getBoundingClientRect();
  return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`;
};
const pageOverflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
/** Reload with another farm scope (the mock database reseeds; the session survives through the refresh cookie). */
const setFarm = async (p, selection, path) => {
  await p.evaluate(
    (s) => localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: s }, version: 1 })),
    selection,
  );
  await p.goto(`http://localhost:5173${path}`);
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
};
const settingsState = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main');
    // The Callout box (src/shared/ui/Callout.tsx: `rounded-callout`).
    const callout = main.querySelector('.rounded-callout');
    const b = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize} ${s.backgroundColor}`;
    };
    return {
      callout: callout ? `${callout.innerText.trim()} | ${b(callout)}` : null,
      textboxes: main.querySelectorAll('input:not([type=hidden]), textarea').length,
      pressed: main.querySelectorAll('[aria-pressed=true]').length,
      saveButtons: [...main.querySelectorAll('button')].filter((x) => /Yadda saxla|Təsdiqlə/.test(x.innerText + (x.getAttribute('aria-label') ?? ''))).length,
      allFarmsPrompts: [...main.querySelectorAll('*')].filter((x) => x.children.length === 0 && /^Bağ seçin — hər bağın/.test(x.textContent)).length,
      salaryStart: [...main.querySelectorAll('*')].find((x) => x.children.length === 0 && /yalnız Sahib yazır|-dən ·/.test(x.textContent))?.textContent ?? null,
    };
  });
const termRow = (p) =>
  p.evaluate(() => {
    const label = [...document.querySelectorAll('main span')].find((s) => /^terminologiya$/i.test(s.textContent.trim()));
    if (!label) return null;
    const row = label.parentElement;
    return {
      buttons: [...row.querySelectorAll('button')].map((b) => b.innerText.trim()),
      texts: [...row.querySelectorAll(':scope > span')].map((s) => s.innerText.trim()),
      box: (() => {
        const r = row.getBoundingClientRect();
        return `${Math.round(r.width)}x${Math.round(r.height)}`;
      })(),
    };
  });
const formState = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    if (!d) return null;
    const r = d.getBoundingClientRect();
    const fields = [...d.querySelectorAll('input, select')].map((el) => {
      const label = el.id ? d.querySelector(`label[for="${el.id}"]`)?.innerText.replace(/\s+/g, ' ').trim() : el.getAttribute('aria-label');
      const hint = el.getAttribute('aria-describedby')
        ?.split(' ')
        .map((id) => document.getElementById(id)?.innerText)
        .filter(Boolean)
        .join(' / ');
      const opts = el.tagName === 'SELECT' ? [...el.options].map((o) => o.text).join(' | ') : undefined;
      const b = el.getBoundingClientRect();
      return `${(label ?? '?').slice(0, 40)} = «${el.value}»${el.disabled ? ' DISABLED' : ''}${opts ? ` [${opts}]` : ''}${hint ? ` hint «${hint}»` : ''} ${Math.round(b.width)}x${Math.round(b.height)}`;
    });
    return {
      dialog: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
      fields,
      scrollX: [d, ...d.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible').length,
    };
  });
/** The person's table row, or its card below 820 px (CatalogList phone cards). */
const rowOf = (p, name) => p.locator(width < 820 ? 'main li' : 'main tr', { hasText: name }).first();
const openEdit = async (p, name) => {
  if (width < 820) await rowOf(p, name).getByRole('button', { name: /^Redaktə/ }).click();
  else await p.getByRole('button', { name: `Redaktə et: ${name}` }).first().click();
  await wait(p, 900);
};
const closeDialog = async (p) => {
  await p.keyboard.press('Escape');
  await wait(p, 400);
};

try {
  for (const email of ['menecer@shoomla.az', 'sahib@shoomla.az', 'muhasib@shoomla.az']) {
    const who = email.split('@')[0];
    const p = await openApp(browser, '/registry/config', width, 900, email);
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await step(`${who} M-1 settings f1`, async () => {
      await setFarm(p, 'f1', '/registry/config');
      show(`${who} M-1 settings Quba`, await settingsState(p));
      show(`${who} M-20 overflow settings`, await pageOverflow(p));
    });
    await step(`${who} M-2 settings f2`, async () => {
      await setFarm(p, 'f2', '/registry/config');
      show(`${who} M-2 settings Şamaxı`, await settingsState(p));
    });
    await step(`${who} M-5 settings all`, async () => {
      await setFarm(p, 'all', '/registry/config');
      show(`${who} M-5 settings Bütün bağlar`, await settingsState(p));
    });
    await step(`${who} M-7 term row`, async () => {
      await setFarm(p, 'f1', '/orchards');
      show(`${who} M-7 term row`, await termRow(p));
    });
    await step(`${who} M-9 Elşən`, async () => {
      await setFarm(p, 'f1', '/registry/staff');
      await openEdit(p, 'Elşən Quliyev');
      show(`${who} M-9 edit Elşən Quliyev`, await formState(p));
      await closeDialog(p);
    });
    await step(`${who} M-12 Kamran`, async () => {
      await openEdit(p, 'Kamran Əliyev');
      show(`${who} M-12 edit Kamran Əliyev`, await formState(p));
      await closeDialog(p);
    });
    if (who === 'menecer') {
      await step('menecer M-10 position save', async () => {
        const bodies = [];
        p.on('request', (r) => {
          if (r.method() === 'PATCH' && /\/v1\/employees\//.test(new URL(r.url()).pathname)) bodies.push(r.postData());
        });
        const answers = [];
        p.on('response', (r) => {
          if (r.request().method() === 'PATCH' && /\/v1\/employees\//.test(new URL(r.url()).pathname)) answers.push(r.status());
        });
        await openEdit(p, 'Elşən Quliyev');
        const d = p.locator('[role=dialog]').last();
        await d.getByLabel(/^Vəzifə/).fill('Baş briqadir');
        await d.getByRole('button', { name: 'Yadda saxla' }).click();
        await wait(p, 1300);
        show('menecer M-10 PATCH bodies', bodies);
        show('menecer M-10 PATCH status', answers);
        show('menecer M-10 toasts', await p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim())));
      });
      await step('menecer M-15 back-dated leave day', async () => {
        await rowOf(p, 'Rauf Hüseynov').getByRole('switch').click();
        await wait(p, 700);
        const d = p.locator('[role=dialog]').last();
        await d.getByLabel(/^İşdən çıxma tarixi/).fill('2026-10-20');
        await d.getByRole('button', { name: 'Deaktiv et' }).click();
        await wait(p, 1200);
        show('menecer M-15 dialog after', await p.evaluate(() => {
          const x = [...document.querySelectorAll('[role=dialog]')].at(-1);
          if (!x) return null;
          const alert = x.querySelector('[role=alert]');
          return { alert: alert ? `${alert.innerText} | ${(() => { const r = alert.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; })()}` : null, dialog: (() => { const r = x.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; })() };
        }));
        await closeDialog(p);
      });
    }
    await step(`${who} M-11 Tural`, async () => {
      await setFarm(p, 'f2', '/registry/staff');
      await openEdit(p, 'Tural Həsənov');
      show(`${who} M-11 edit Tural Həsənov`, await formState(p));
      await closeDialog(p);
    });
    if (who === 'menecer') {
      await step('menecer M-19 staff all', async () => {
        await setFarm(p, 'all', '/registry/staff');
        show('menecer M-19 staff Bütün bağlar', await p.evaluate(() => ({
          primary: [...document.querySelectorAll('main button')].filter((b) => /Yeni işçi/.test(b.innerText)).length,
          pencils: document.querySelectorAll('main button[aria-label^="Redaktə et"]').length,
          switches: document.querySelectorAll('main [role=switch]').length,
          rows: document.querySelectorAll('main tbody tr').length,
        })));
        show('menecer M-20 overflow staff', await pageOverflow(p));
      });
    }
    show(`console errors (${who})`, errors);
    await p.context().close();
  }
} finally {
  await browser.close();
}
