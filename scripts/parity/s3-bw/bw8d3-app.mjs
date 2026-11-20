// Group BW8d sub-slice BW8d3 (docs/inventory/drafts/bw8d-farm-settings-users.md D3-1 .. D3-15): the settings write
// (`UpdateFarmSettingsRequestDTO` + the pending BR keys, each alone) and the salary start (`SetSalaryStartRequestDTO`),
// measured on http://localhost:5173 (dev server: npx vite). One page for the Sahib (the MSW database lives in the
// page): «Tənzimləmələr» on Quba: norm 25, the wage period and weekday, the level-2 chip and back, tara / lot / row
// spacing / start point, an empty norm and lease 367 (field errors, nothing sent); Şamaxı: a salary start month 37
// back (the window error), then 2026-03 (set); the land list's term toggle and back; the readers of the same settings:
// the kvartal wizard defaults, the finance lock chip. Then the Mühasib's and the Menecer's «Tənzimləmələr» (read
// only). Prints every /v1/farm-settings write with its body, every /v1 answer >= 400, every console error, overflow.
// Usage: node scripts/parity/s3-bw/bw8d3-app.mjs [width] > scripts/parity/s3-bw/out/bw8d3-app-<width>.txt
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
const alerts = (p) => p.evaluate(() => [...document.querySelectorAll('main [role=alert]')].map((x) => x.innerText.trim()));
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
          ? `input=${JSON.stringify(input.value)}${input.disabled ? ' off' : ''}`
          : pressed.length
            ? `pressed=${pressed.join('|')}`
            : `text=${JSON.stringify(control.innerText.replace(/\n/g, ' / ').slice(0, 90))}`;
        return `${label} → ${value}${soon}`;
      }),
    ),
  );

/** Logs the settings writes (method, path, body), /v1 answers >= 400 and console errors of a page. */
function watch(p) {
  const log = { bad: [], writes: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!url.pathname.startsWith('/v1/farm-settings') || r.method() === 'GET') return;
    let body = null;
    try {
      body = r.postDataJSON();
    } catch {}
    log.writes.push(`${r.method()} ${url.pathname} ${JSON.stringify(body)}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 220);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${url.replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}

/** Types into a settings field and leaves it (Tab), then waits for the answer. */
const typeAndLeave = async (p, label, value) => {
  const input = p.getByRole('textbox', { name: label, exact: true });
  await input.fill(value);
  await input.press('Tab');
  await wait(p, 900);
};
const pick = async (p, group, option) => {
  await p.getByRole('group', { name: group, exact: true }).getByRole('button', { name: option, exact: true }).click();
  await wait(p, 900);
};
const thisMonth = new Date().toISOString().slice(0, 7);
const shiftMonth = (month, months) => {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + months;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
};

page = await openApp(browser, '/registry/config', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 900);
console.log(`== width ${width} ==`);

await step('Quba rows before', async () => {
  await pickFarm(page, 'Quba Bağı');
  show('Quba rows before', await settingRows(page));
  show('overflow settings', await overflow(page));
});

await step('D3-1 norm 25', async () => {
  await typeAndLeave(page, 'Norma kənarlaşma həddi (%)', '25');
  show('D3-1 toasts', await toasts(page));
});
await step('D3-2 wage period «Aylıq»', async () => {
  await pick(page, 'İşçi ödəniş dövrü', 'Aylıq');
  show('D3-2 toasts', await toasts(page));
});
await step('D3-3 weekday «B.e»', async () => {
  await pick(page, 'Ödəniş günü (həftəlik dövrdə)', 'B.e');
  show('D3-3 toasts', await toasts(page));
});
await step('D3-4 level-2 chip «Parsel» and back', async () => {
  await pick(page, '2-ci səviyyənin adı', 'Parsel');
  await pick(page, '2-ci səviyyənin adı', 'Kvartal');
  show('D3-4 toasts', await toasts(page));
});
await step('D3-6 tara 14, lot 30, row spacing 3,5, start point', async () => {
  await typeAndLeave(page, 'Kənar tara xəbərdarlığı (gün)', '14');
  await typeAndLeave(page, 'Saxlama lotu xəbərdarlığı (gün) — DEFAULT', '30');
  await typeAndLeave(page, 'Cərgə arası məsafə (m)', '3,5');
  await typeAndLeave(page, 'Kvartal başlanğıc nöqtəsi', 'Yol tərəfi');
  show('D3-6 alerts', await alerts(page));
});
await step('D3-7 empty norm; D3-9 lease 367 (no request)', async () => {
  const before = log.writes.length;
  await typeAndLeave(page, 'Norma kənarlaşma həddi (%)', '');
  await typeAndLeave(page, 'İcarə bitmə xəbərdarlığı (gün)', '367');
  show('D3-7 / D3-9 field errors', await alerts(page));
  show('D3-7 / D3-9 writes sent', log.writes.length - before);
  show('overflow with errors', await overflow(page));
});
await step('Quba rows after', async () => {
  await go(page, '/registry/parties');
  await go(page, '/registry/config');
  show('Quba rows after', await settingRows(page));
});

await step('D3-15 Şamaxı: a month 37 back', async () => {
  await pickFarm(page, 'Şamaxı Bağı');
  const month = page.getByLabel('Maaş uçotunun başlanğıc ayı', { exact: true });
  await month.fill(shiftMonth(thisMonth, -37));
  await page.getByRole('button', { name: 'Təsdiqlə…' }).click();
  await wait(page, 600);
  const d = page.getByRole('dialog', { name: 'Maaş uçotunun başlanğıc ayı' });
  show('confirm text', await d.innerText());
  show('overflow confirm', await overflow(page));
  await d.getByRole('button', { name: 'Təsdiq edirəm' }).click();
  await wait(page, 1200);
  show('D3-15 dialogs open', await page.getByRole('dialog').count());
  show('D3-15 field error', await alerts(page));
  show('overflow window error', await overflow(page));
});
await step('D3-13 Şamaxı: 2026-03', async () => {
  const month = page.getByLabel('Maaş uçotunun başlanğıc ayı', { exact: true });
  await month.fill('2026-03');
  show('error cleared on edit', await alerts(page));
  await page.getByRole('button', { name: 'Təsdiqlə…' }).click();
  await wait(page, 600);
  await page.getByRole('dialog', { name: 'Maaş uçotunun başlanğıc ayı' }).getByRole('button', { name: 'Təsdiq edirəm' }).click();
  await wait(page, 1300);
  show('D3-13 toasts', await toasts(page));
  show('Şamaxı rows', await settingRows(page));
});

await step('D3-5 land term toggle (Quba) and back', async () => {
  await go(page, '/orchards');
  await pickFarm(page, 'Quba Bağı');
  const row = page.getByText('Terminologiya', { exact: true }).locator('..');
  await row.getByRole('button', { name: 'Seksiya' }).click();
  await wait(page, 1000);
  show('D3-5 buttons', await row.getByRole('button').allInnerTexts());
  await row.getByRole('button', { name: 'Blok' }).click();
  await wait(page, 1000);
  show('D3-5 buttons back', await row.getByRole('button').allInnerTexts());
  show('overflow land', await overflow(page));
});

await step('reader: kvartal wizard defaults (Quba, written 3,5 / Yol tərəfi)', async () => {
  const add = page.getByRole('button', { name: /əlavə et$/ }).first();
  await add.click();
  await wait(page, 1000);
  const d = page.getByRole('dialog').last();
  show('wizard row spacing', await d.getByLabel(/Cərgə arası/).first().inputValue());
  show('wizard start point', await d.getByLabel(/Başlanğıc nöqtəsi/).first().inputValue());
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('reader: finance lock chip (Quba)', async () => {
  await go(page, '/finance');
  show('chip', await page.getByRole('button', { name: /^Dövr kilidi$|^Kilid:/ }).first().innerText());
});

show('settings writes', log.writes.splice(0));
show('problems', log.bad.splice(0));

for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az']) {
  page = await openApp(browser, '/registry/config', width, 900, email);
  const other = watch(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  await step(`D3-11 ${email} Tənzimləmələr Quba`, async () => {
    await pickFarm(page, 'Quba Bağı');
    show(`${email} rows`, await settingRows(page));
    show(`${email} inputs`, await page.locator('main input:not([disabled])').count());
    show('overflow', await overflow(page));
  });
  show(`${email} writes`, other.writes);
  show(`${email} problems`, other.bad);
}
await browser.close();
