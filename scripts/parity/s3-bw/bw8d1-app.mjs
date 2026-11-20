// Group BW8d sub-slice BW8d1 (docs/inventory/drafts/bw8d-farm-settings-users.md D1-1 .. D1-14): the farm settings read
// (`FarmSettingsResponseDTO` + the mock's BR extras) and the period lock answer, measured on http://localhost:5173 (dev
// server: npx vite). One page for the Sahib (the MSW database lives in the page): «Tənzimləmələr» on Quba, Şamaxı and
// «Bütün bağlar»; the finance lock chip and the lock modal (the open-items line from the pending preview, a save); the
// chip under «Bütün bağlar»; the readers of the same read: the kvartal list and wizard (terms, row spacing, start
// point), a kvartal detail, Əkinlər. Then the Mühasib's and the Menecer's «Tənzimləmələr». Prints the key set of the
// first settings answer, every /v1/farm-settings request (body keys), every /v1 answer >= 400, every console error,
// overflow. Usage: node scripts/parity/s3-bw/bw8d1-app.mjs [width] > scripts/parity/s3-bw/out/bw8d1-app-<width>.txt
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
const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
const overflow = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const scrollers = d
      ? [d, ...d.querySelectorAll('*')].filter(
          (e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible',
        )
      : [];
    return {
      page: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      dialogScrollX: scrollers.map((e) => `${e.tagName}.${String(e.className).slice(0, 40)} ${e.scrollWidth}/${e.clientWidth}`),
    };
  });
/** Client-side navigation (a reload would reseed the mock database). */
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1400);
};
const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1300);
};
/** Every settings row: its label and what its control shows (input value, pressed option, text). */
const settingRows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main h2')].flatMap((h) =>
      [...h.closest('div').parentElement.children].slice(1).map((row) => {
        const label = row.querySelector('p')?.textContent ?? '';
        const control = row.children[1];
        if (!control) return label;
        const input = control.querySelector('input');
        const pressed = [...control.querySelectorAll('button[aria-pressed=true]')].map((b) => b.textContent);
        const soon = control.querySelector('[title="Tezliklə"]') ? ' (tezliklə)' : '';
        const value = input
          ? `input=${JSON.stringify(input.value)} ph=${JSON.stringify(input.placeholder)}${input.disabled ? ' off' : ''}`
          : pressed.length
            ? `pressed=${pressed.join('|')}`
            : `text=${JSON.stringify(control.innerText.replace(/\n/g, ' / ').slice(0, 90))}`;
        return `${label} → ${value}${soon}`;
      }),
    ),
  );

/** Logs the settings requests, /v1 answers >= 400 and console errors of a page; keeps the first settings answer's keys. */
function watch(p) {
  const log = { bad: [], settings: [], keys: null };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!url.pathname.startsWith('/v1/farm-settings')) return;
    let body = null;
    try {
      body = r.postDataJSON();
    } catch {}
    log.settings.push(`${r.method()} ${url.pathname}${url.search}${body ? ` keys=${Object.keys(body).join(',')}` : ''}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 160);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${url.replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
    if (!log.keys && /\/v1\/farm-settings\?/.test(url) && r.request().method() === 'GET' && r.status() === 200) {
      try {
        log.keys = Object.keys((await r.json()).data);
      } catch {}
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}

page = await openApp(browser, '/registry/config', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 900);
console.log(`== width ${width} ==`);

await step('D1-7 .. D1-10 Tənzimləmələr Quba (Sahib)', async () => {
  await pickFarm(page, 'Quba Bağı');
  show('Quba rows', await settingRows(page));
  show('overflow settings', await overflow(page));
});
show('D1-1 settings answer keys', log.keys);

await step('Tənzimləmələr Şamaxı (Sahib)', async () => {
  await pickFarm(page, 'Şamaxı Bağı');
  show('Şamaxı rows', await settingRows(page));
});

await step('«Bütün bağlar» Tənzimləmələr', async () => {
  await pickFarm(page, 'Bütün bağlar');
  show('all: «Bağ seçin» count', await page.getByText(/^Bağ seçin/).count());
});

await step('D1-3 .. D1-6 lock chip and modal (Quba)', async () => {
  await go(page, '/finance');
  await pickFarm(page, 'Quba Bağı');
  const chip = page.getByRole('button', { name: /^Dövr kilidi$|^Kilid:/ }).first();
  show('chip before', await chip.innerText());
  await chip.click();
  await wait(page, 900);
  const d = page.getByRole('dialog', { name: 'Dövr kilidi' });
  show('modal text', (await d.innerText()).split('\n').filter(Boolean).slice(0, 6));
  await d.getByRole('button', { name: 'Keçən ayın sonu' }).click();
  await wait(page, 1200);
  show('D1-4 open-items line', await d.getByText(/Bağlanan dövrdə açıq işlər/).allInnerTexts());
  show('overflow lock modal', await overflow(page));
  await d.getByRole('button', { name: 'Saxla' }).click();
  await wait(page, 1300);
  show('D1-4 toasts', await toasts(page));
  show('chip after', await page.getByRole('button', { name: /^Dövr kilidi$|^Kilid:/ }).first().innerText());
});

await step('D1-3 «Bütün bağlar» chip', async () => {
  await pickFarm(page, 'Bütün bağlar');
  show('chip all', await page.getByRole('button', { name: /^Dövr kilidi$|^Kilid:/ }).first().innerText());
});

await step('D1-1, D1-2, D1-11 kvartal list and wizard (Quba)', async () => {
  await go(page, '/orchards');
  await pickFarm(page, 'Quba Bağı');
  const add = page.getByRole('button', { name: /əlavə et$/ }).first();
  show('add button', await add.innerText());
  await add.click();
  await wait(page, 1000);
  const d = page.getByRole('dialog').last();
  show('wizard row spacing', await d.getByLabel(/Cərgə arası/).first().inputValue());
  show('wizard start point', await d.getByLabel(/Başlanğıc nöqtəsi/).first().inputValue());
  show('overflow wizard', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('D1-11 wizard (Şamaxı, «Parsel»)', async () => {
  // A route change drops the open drawer of the list.
  await go(page, '/plantings');
  await go(page, '/orchards');
  show('dialogs left', await page.getByRole('dialog').count());
  await pickFarm(page, 'Şamaxı Bağı');
  const add = page.getByRole('button', { name: /əlavə et$/ }).first();
  show('add button', await add.innerText());
  await add.click();
  await wait(page, 1000);
  const d = page.getByRole('dialog').last();
  show('wizard row spacing', await d.getByLabel(/Cərgə arası/).first().inputValue());
  show('wizard start point', await d.getByLabel(/Başlanğıc nöqtəsi/).first().inputValue());
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('D1-1 kvartal detail (Quba f1k1)', async () => {
  await go(page, '/plantings');
  await pickFarm(page, 'Quba Bağı');
  await go(page, '/orchards/f1k1');
  show('detail headings', await page.getByRole('heading').allInnerTexts());
  show('overflow detail', await overflow(page));
});

await step('Əkinlər (terms per orchard)', async () => {
  await go(page, '/plantings');
  await pickFarm(page, 'Bütün bağlar');
  show('plantings heading', await page.getByRole('heading', { level: 1 }).first().innerText());
  show('overflow plantings', await overflow(page));
});

show('settings requests', log.settings.splice(0));
show('problems', log.bad.splice(0));

for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az']) {
  page = await openApp(browser, '/registry/config', width, 900, email);
  const other = watch(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  await step(`D1-12 ${email} Tənzimləmələr Quba`, async () => {
    await pickFarm(page, 'Quba Bağı');
    show(`${email} rows`, await settingRows(page));
    show('overflow', await overflow(page));
  });
  show(`${email} problems`, other.bad);
}
await browser.close();
