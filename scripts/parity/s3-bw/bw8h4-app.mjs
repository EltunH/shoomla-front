// Group BW8h sub-slice BW8h4 (docs/inventory/drafts/bw8h-materials-tara.md H4-1 .. H4-17): the tara types on the backend
// contract (`/v1/tara-types`). Measured on http://localhost:5173 (dev server: npx vite). The Sahib on Quba Bağı: the
// «Tara növləri» rows; a new type (body keys, life emptied), a new type with «+ Yeni vahid» and an opening stock
// (`POST /v1/units` first), the duplicate and the similar-material warnings of the pending preview, life 60; the edit
// (PATCH keys, an emptied note), a unit change of a used type (the intended 422 3.7.5-unit), «Aktiv» off and on, «Sil»
// with a reason (DELETE query) and of a used type. The other readers of the types: the «Yeni tara qəbzi» type select,
// the journal type filter, «harada nə qədər» of the new type, the finance «Yeni gəlir» tara lines, «Reyestr ›
// Vahidlər»; then Şamaxı, «Bütün bağlar», the Operator, the Viewer and the Mühasib. After every step it prints the
// watched calls (method, path, query keys, body keys), the /v1 answers >= 400, the console errors, the texts and
// overflow.
// Usage: node scripts/parity/s3-bw/bw8h4-app.mjs [width] > scripts/parity/s3-bw/out/bw8h4-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1500);
};
const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1500);
};
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );

const WATCHED = /^\/v1\/(tara-types|tara\/types|units|finance\/sales\/preview)/;
function watch(p) {
  const log = { bad: [], calls: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!WATCHED.test(url.pathname)) return;
    if (r.method() === 'GET' && url.pathname === '/v1/units') return;
    const query = [...url.searchParams.entries()]
      .map(([key, value]) => (['farmId', 'reason'].includes(key) ? `${key}=${value}` : key))
      .join('&');
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) body = ` body {${Object.keys(json).toSorted().join(',')}} ${JSON.stringify(json).slice(0, 220)}`;
    } catch {}
    log.calls.push(`${r.method()} ${url.pathname} ?${query}${body}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 300);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${url.replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}
const flush = (log, tag) => {
  show(`${tag} calls`, [...new Set(log.calls)]);
  show(`${tag} bad`, log.bad);
  log.calls.length = 0;
  log.bad.length = 0;
};
const openAs = async (email, path = '/materials') => {
  page = await openApp(browser, path, width, 900, email);
  const log = watch(page);
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith(path)) await go(page, path);
  return log;
};
const openTaraTab = async () => {
  await page.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(page, 1500);
};
const typesCard = () =>
  page.locator('section', { has: page.getByRole('heading', { name: /^Tara növləri/ }) });
const typeRows = async () => (await typesCard().getByRole('listitem').allInnerTexts()).map(clean);

async function typeForm(log, tag, { open, fill, expectSave = true }) {
  await open();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await dialog.getByRole('combobox', { name: 'Vahid' }).waitFor();
  show(`${tag} title`, clean(await dialog.getByRole('heading').first().innerText()));
  await fill(dialog);
  await wait(page, 1200);
  show(`${tag} warnings`, (await dialog.locator('p').allInnerTexts()).map(clean).filter((x) => /artıq var|qiymət|il yazın|vahidi|İlkin qalıq yazılmadı/.test(x)));
  const save = dialog.getByRole('button', { name: 'Yadda saxla' });
  show(`${tag} save enabled`, await save.isEnabled());
  show(`${tag} overflow`, await overflow(page));
  if (expectSave && (await save.isEnabled())) {
    await save.click();
    await wait(page, 1500);
  }
  show(`${tag} dialog open`, await dialog.isVisible());
  if (await dialog.isVisible()) {
    show(`${tag} field errors`, (await dialog.getByRole('alert').allInnerTexts()).map(clean));
    await dialog.getByRole('button', { name: 'İmtina' }).click();
    await wait(page, 400);
  }
  show(`${tag} toasts`, await toasts(page));
  flush(log, tag);
}
const newType = () => page.getByRole('button', { name: 'Tara növü', exact: true }).click();
const editType = (name) => () => page.getByRole('button', { name: `Redaktə · ${name}` }).click();

console.log(`== width ${width} ==`);
let log = await openAs('sahib@shoomla.az');
await pickFarm(page, 'Quba Bağı');
await openTaraTab();
await step('H4-1 rows', async () => {
  show('H4-1 Quba rows', await typeRows());
  show('H4-1 overflow', await overflow(page));
  flush(log, 'H4-1');
});

await step('H4-4 new type', () =>
  typeForm(log, 'H4-4 Plastik qutu', {
    open: newType,
    fill: async (d) => {
      show('H4-4 unit options', (await d.getByRole('combobox', { name: 'Vahid' }).locator('option').allInnerTexts()).map(clean));
      await d.getByRole('textbox', { name: /^Ad/ }).fill('Plastik qutu');
      await d.getByRole('spinbutton', { name: 'Qiymət (₼/vahid)' }).fill('3');
      await d.getByRole('spinbutton', { name: 'Ömür (il)' }).fill('');
    },
  }),
);
await step('H4-6 new unit + H4-5 opening', () =>
  typeForm(log, 'H4-6 Yeni yeşik', {
    open: newType,
    fill: async (d) => {
      await d.getByRole('textbox', { name: /^Ad/ }).fill('Yeni yeşik');
      await d.getByRole('combobox', { name: 'Vahid' }).selectOption({ label: '+ Yeni vahid əlavə et…' });
      await d.getByRole('textbox', { name: 'Yeni vahid' }).fill('yeşik');
      await d.getByRole('spinbutton', { name: 'Qiymət (₼/vahid)' }).fill('2');
      await d.getByRole('spinbutton', { name: 'İlkin qalıq (say)' }).fill('10');
    },
  }),
);
await step('H4-6 Q95 «ƏDƏD»', () =>
  typeForm(log, 'H4-6 ƏDƏD', {
    open: newType,
    fill: async (d) => {
      await d.getByRole('textbox', { name: /^Ad/ }).fill('Ədəd səbət');
      await d.getByRole('combobox', { name: 'Vahid' }).selectOption({ label: '+ Yeni vahid əlavə et…' });
      await d.getByRole('textbox', { name: 'Yeni vahid' }).fill('ƏDƏD');
    },
  }),
);
await step('H4-7 duplicate', () =>
  typeForm(log, 'H4-7 bim', {
    open: newType,
    fill: async (d) => d.getByRole('textbox', { name: /^Ad/ }).fill('bim'),
    expectSave: false,
  }),
);
await step('H4-8 similar material', () =>
  typeForm(log, 'H4-8 Anker qutusu', {
    open: newType,
    fill: async (d) => {
      await d.getByRole('textbox', { name: /^Ad/ }).fill('Anker qutusu');
      await wait(page, 800);
      show('H4-8 text boxes', await d.getByRole('textbox').count());
    },
    expectSave: false,
  }),
);
await step('H4-15 life 60', () =>
  typeForm(log, 'H4-15 life 60', {
    open: newType,
    fill: async (d) => {
      await d.getByRole('textbox', { name: /^Ad/ }).fill('Plastik qab');
      await d.getByRole('spinbutton', { name: 'Ömür (il)' }).fill('60');
    },
  }),
);
await step('H4-9 edit', () =>
  typeForm(log, 'H4-9 Taxta palet', {
    open: editType('Taxta palet'),
    fill: async (d) => {
      await d.getByRole('spinbutton', { name: 'Qiymət (₼/vahid)' }).fill('16');
      await d.getByRole('textbox', { name: 'Qeyd' }).fill('');
    },
  }),
);
await step('H4-10 unit of a used type', () =>
  typeForm(log, 'H4-10 Plastik yeşik → kq', {
    open: editType('Plastik yeşik'),
    fill: async (d) => d.getByRole('combobox', { name: 'Vahid' }).selectOption({ label: 'kq' }),
  }),
);
await step('H4-12 toggle', async () => {
  const row = typesCard().getByRole('listitem').filter({ hasText: /^Bim/ });
  await row.getByRole('button', { name: 'Aktiv' }).click();
  await wait(page, 1200);
  show('H4-12 off toasts', await toasts(page));
  await row.getByRole('button', { name: 'Deaktiv' }).click();
  await wait(page, 1200);
  show('H4-12 on toasts', await toasts(page));
  flush(log, 'H4-12');
});
await step('H4-14 delete a used type', async () => {
  await page.getByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Plastik yeşik' }).click();
  await wait(page, 800);
  show('H4-14 dialog', await page.getByRole('dialog').count());
  show('H4-14 toasts', await toasts(page));
  flush(log, 'H4-14');
});
await step('H4-13 delete with a reason', async () => {
  await page.getByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Köhnə səbət' }).click();
  const dialog = page.getByRole('dialog', { name: '«Köhnə səbət» silinsin?' });
  await dialog.waitFor();
  const confirm = dialog.getByRole('button', { name: 'Sil', exact: true });
  show('H4-13 confirm enabled empty', await confirm.isEnabled());
  await dialog.getByRole('textbox', { name: /^Silmə səbəbi/ }).fill('səhv yaradılıb');
  show('H4-13 confirm enabled', await confirm.isEnabled());
  show('H4-13 overflow', await overflow(page));
  await confirm.click();
  await wait(page, 1500);
  show('H4-13 toasts', await toasts(page));
  show('H4-13 rows after', await typeRows());
  flush(log, 'H4-13');
});

await step('reader: «Yeni tara qəbzi» type select', async () => {
  await page.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  const dialog = page.getByRole('dialog', { name: 'Tara qəbzi' });
  await dialog.waitFor();
  await wait(page, 1200);
  show('receipt type options', (await dialog.getByRole('combobox', { name: /^Tara növü/ }).locator('option').allInnerTexts()).map(clean));
  await dialog.getByRole('combobox', { name: /^Tara növü/ }).selectOption({ label: /^Yeni yeşik/ }).catch(() => {});
  await wait(page, 1000);
  show('receipt balance line', clean(await dialog.getByTestId('tara-balance').innerText().catch(() => 'n/a')));
  await dialog.getByRole('button', { name: 'İmtina' }).click();
  await wait(page, 400);
  flush(log, 'receipt form');
});
await step('reader: journal type filter and the opening receipt', async () => {
  const filter = page.getByRole('combobox', { name: 'Tara — hamısı' });
  show('journal type options', (await filter.locator('option').allInnerTexts()).map(clean));
  const main = clean(await page.locator('main').innerText());
  show('journal İlkin qalıq lines', main.match(/[^\n]{0,50}İlkin qalıq[^\n]{0,30}/g)?.slice(0, 3) ?? []);
  flush(log, 'journal');
});
await step('reader: «harada nə qədər» of Yeni yeşik', async () => {
  await typesCard().getByRole('button', { name: /^Yeni yeşik/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Yeni yeşik — harada nə qədər' });
  await dialog.waitFor();
  await wait(page, 800);
  show('places text', clean(await dialog.innerText()));
  await dialog.getByRole('button', { name: 'Bağla' }).click();
  flush(log, 'places');
});
await step('reader: finance «Yeni gəlir» tara lines', async () => {
  await go(page, '/finance?tab=income');
  await page.getByRole('button', { name: 'Yeni gəlir' }).first().click();
  await wait(page, 1200);
  await page.getByRole('switch', { name: /^Yüklə qayıdan tara getdi/ }).click();
  await wait(page, 2000);
  show('income tara type options', (await page.getByRole('combobox', { name: 'Tara növü' }).first().locator('option').allInnerTexts()).map(clean));
  show('income overflow', await overflow(page));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  flush(log, 'finance income');
});
await step('reader: «Reyestr › Vahidlər» has the new unit', async () => {
  await go(page, '/registry/units');
  await wait(page, 1200);
  const main = clean(await page.locator('main').innerText());
  show('units list has yeşik', /\byeşik\b/.test(main));
  flush(log, 'registry units');
});
await step('Şamaxı rows', async () => {
  await go(page, '/materials');
  await pickFarm(page, 'Şamaxı Bağı');
  await openTaraTab();
  show('Şamaxı rows', await typeRows());
  flush(log, 'Şamaxı');
});
await step('H4-3 «Bütün bağlar»', async () => {
  await pickFarm(page, 'Bütün bağlar');
  await wait(page, 800);
  show('all farms rows', await typeRows());
  await typesCard().getByRole('button', { name: /^Redaktə · / }).first().click();
  await wait(page, 600);
  show('all farms pencil toasts', await toasts(page));
  show('all farms overflow', await overflow(page));
  flush(log, 'H4-3');
});
await page.context().close();

for (const email of ['menecer@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az']) {
  await step(`H4-16 ${email}`, async () => {
    log = await openAs(email);
    await openTaraTab();
    show(`${email} rows`, await typeRows());
    show(
      `${email} write buttons`,
      await page.getByRole('button', { name: /^(Tara növü|Aktiv|Deaktiv|Redaktə · .*|Sil \(yalnız.*)$/ }).count(),
    );
    show(`${email} overflow`, await overflow(page));
    flush(log, email);
    await page.context().close();
  });
}
await browser.close();
