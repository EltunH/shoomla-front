// Group BW8g sub-slice BW8g5 (docs/inventory/drafts/bw8g-field-work-attendance.md G5-1 .. G5-18): the attendance days
// on `AttendanceDayResponseDTO` (the waiting days one every-page read without `status`, D-g2), the day write (no
// `note: null`, no `updatedAt` on a first write, a missing gender left out), the refusals `3.6.4-14` / `3.6.4-14-crew`,
// the approval `{farmId}` and the tabel on `AttendanceResponseDTO` (+ the BR-47 extras of the mock). Measured on
// http://localhost:5173 (dev server: npx vite). The Sahib on Quba Bağı: the tab, a correction of today, a refused crew
// line twice, the October sheet with a staff month, the approval of the 26.10 pending day; a refresh; the plan drawer
// (reads the same days for its N2 gate); «Bütün bağlar». Then the Operator (a past day → pending), the Menecer (no
// approve), the Viewer and the Aqronom (read only). After every write and every refresh it prints the /v1 answers
// >= 400 and the console errors, the attendance calls (method, path, query keys, body), the texts read, overflow.
// Usage: node scripts/parity/s3-bw/bw8g5-app.mjs [width] > scripts/parity/s3-bw/out/bw8g5-app-<width>.txt
import { chromium, openApp } from '../../../proto.mjs';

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
const lines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );
const localDay = (offset = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const WATCHED = /^\/v1\/(attendance-days|work-entries\/attendance)/;
function watch(p) {
  const log = { bad: [], calls: [], bodies: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!WATCHED.test(url.pathname)) return;
    const method = r.method();
    const query = [...url.searchParams.entries()]
      .map(([key, value]) => (key === 'farmId' ? `${key}=${value}` : key))
      .join('&');
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) {
        body = ` body {${Object.keys(json).toSorted().join(',')}}`;
        log.bodies.push(`${method} ${url.pathname} ${JSON.stringify(json)}`);
      }
    } catch {}
    log.calls.push(`${method} ${url.pathname.replace(/\d{4}-\d{2}-\d{2}/, '{day}')} ?${query}${body}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 240);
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
  show(`${tag} write bodies`, log.bodies);
  show(`${tag} bad`, log.bad);
  log.calls.length = 0;
  log.bad.length = 0;
  log.bodies.length = 0;
};

const openTab = async () => {
  await page.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
  await wait(page, 1500);
};
const todayLine = async () =>
  lines(await page.locator('main').innerText()).filter((l) => /^Bu gün|təsdiq gözləyir$/.test(l));
const openDialog = async () => {
  await page.getByRole('button', { name: 'Davamiyyət yaz' }).click();
  const box = page.getByRole('dialog', { name: 'Günlük davamiyyət' });
  await box.waitFor();
  await wait(page, 800);
  return box;
};
const setDay = async (box, day) => {
  await box.getByLabel('Gün', { exact: true }).fill(day);
  await wait(page, 1000);
};
const banners = async (box) =>
  lines(await box.innerText()).filter((l) => /SAHİB|qeydi göstərilir|pəncərəsindən|Dəyişiklik var|başqa sətirdədir|cins seçilməyib/.test(l));
const toMonth = async (value) => {
  await page.getByLabel('Ay:').fill(value);
  await wait(page, 1500);
};
const sheet = async () => {
  const text = (title) =>
    page
      .locator('section', { has: page.getByRole('heading', { name: title }) })
      .innerText()
      .then((t) => lines(t).slice(0, 14));
  return {
    staff: await text('Daimi işçilər — adbaad iştirak'),
    crews: await text('Günəmuzd — kateqoriya-cins üzrə (bu ay)'),
    days: await text('Günlük tabel'),
  };
};
const openAs = async (email) => {
  page = await openApp(browser, '/field-work', width, 900, email);
  const log = watch(page);
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
  return log;
};
const refresh = async (log, tag) => {
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
  await openTab();
  flush(log, `${tag} refresh`);
};

console.log(`== width ${width} ==`);
let log = await openAs('sahib@shoomla.az');
await pickFarm(page, 'Quba Bağı');
await openTab();
show('G5-1 / G5-2 / G5-3 today card', await todayLine());
show('G5-1 overflow', await overflow(page));
flush(log, 'open tab');

await step('G5-6 / G5-7 correction of today', async () => {
  const box = await openDialog();
  show('G5-7 banner', await banners(box));
  await box.getByLabel('qeyd (istəyə bağlı)').fill('canlı yoxlama');
  await box.getByRole('button', { name: 'Saxla', exact: true }).click();
  await wait(page, 1500);
  show('G5-7 toasts', await toasts(page));
  show('G5-7 dialog open', await page.getByRole('dialog').count());
  show('G5-7 today card', await todayLine());
  flush(log, 'G5-7 write');
});

await step('G5-9 crew line twice', async () => {
  const box = await openDialog();
  const add = box.getByRole('button', { name: '+ Kateqoriya əlavə et' });
  await add.click();
  const selects = box.getByLabel('kateqoriya seçin', { exact: true });
  const count = await selects.count();
  // The new last line takes the category and gender of the first one.
  const first = await selects.first().inputValue();
  await selects.nth(count - 1).selectOption(first);
  await box.getByLabel('say', { exact: true }).nth(count - 1).fill('2');
  await box.getByRole('button', { name: 'Saxla', exact: true }).click();
  await wait(page, 1500);
  show('G5-9 errors', await banners(box));
  show('G5-9 dialog open', await page.getByRole('dialog').count());
  show('G5-9 overflow', await overflow(page));
  await box.getByRole('button', { name: 'Ləğv et', exact: true }).click();
  await wait(page, 600);
  flush(log, 'G5-9 refused write (intended 422)');
});

await step('G5-13 .. G5-16 October sheet', async () => {
  await toMonth('2026-10');
  show('G5-13 sheet', await sheet());
  await page
    .locator('section', { has: page.getByRole('heading', { name: 'Daimi işçilər — adbaad iştirak' }) })
    .getByRole('button', { name: /Elşən Quliyev/ })
    .click();
  const month = page.getByRole('dialog', { name: 'Elşən Quliyev' });
  await month.waitFor();
  await wait(page, 600);
  show('G5-16 staff month cells', await month.getByRole('img').count());
  show('G5-16 staff month lines', lines(await month.innerText()).filter((l) => /Sİ-/.test(l)));
  show('G5-16 overflow', await overflow(page));
  await month.getByRole('button', { name: 'Bağla', exact: true }).last().click();
  await wait(page, 600);
  flush(log, 'G5-13 sheet');
});

await step('G5-11 approve 26.10', async () => {
  const box = await openDialog();
  await setDay(box, '2026-10-26');
  show('G5-11 banners before', await banners(box));
  await box.getByRole('button', { name: 'Təsdiqlə', exact: true }).first().click();
  await wait(page, 1500);
  show('G5-11 toasts', await toasts(page));
  show('G5-12 banners after', await banners(box));
  await box.getByRole('button', { name: 'Ləğv et', exact: true }).click();
  await wait(page, 600);
  show('G5-2 today card', await todayLine());
  flush(log, 'G5-11 approve');
});

await refresh(log, 'after writes');
show('after refresh today card', await todayLine());

await step('plan drawer reads the same days (N2 gate)', async () => {
  await page.getByRole('button', { name: 'Jurnal' }).click();
  await wait(page, 1200);
  await page.getByRole('button', { name: 'Yeni iş qeydi' }).click();
  await page.getByRole('dialog').waitFor();
  await wait(page, 1500);
  show('plan drawer open', await page.getByRole('dialog').count());
  show('plan overflow', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
  await openTab();
  flush(log, 'plan drawer');
});

await step('G5-18 Bütün bağlar', async () => {
  await pickFarm(page, 'Bütün bağlar');
  await openTab();
  show('G5-18 today card', await todayLine());
  show('G5-18 write button', await page.getByRole('button', { name: 'Davamiyyət yaz' }).count());
  await toMonth('2026-10');
  show('G5-18 sheet', await sheet());
  show('G5-18 overflow', await overflow(page));
  flush(log, 'G5-18 all farms');
});
await page.context().close();

await step('G5-11 Operator writes yesterday', async () => {
  log = await openAs('operator@shoomla.az');
  await openTab();
  show('operator today card', await todayLine());
  const box = await openDialog();
  await setDay(box, localDay(-1));
  show('operator banners', await banners(box));
  await box.getByRole('button', { name: 'Hamısını seç', exact: true }).click();
  await box.getByRole('button', { name: 'Saxla', exact: true }).click();
  await wait(page, 1500);
  show('operator toasts', await toasts(page));
  show('operator badge', await todayLine());
  await toMonth('2026-10');
  show('operator sheet crews', (await sheet()).crews);
  show('operator overflow', await overflow(page));
  flush(log, 'operator');
  await page.context().close();
});

await step('G5-11 Menecer sees no approve', async () => {
  log = await openAs('menecer@shoomla.az');
  await openTab();
  const box = await openDialog();
  await setDay(box, '2026-10-26');
  show('menecer banners', await banners(box));
  show('menecer approve buttons', await box.getByRole('button', { name: 'Təsdiqlə', exact: true }).count());
  await box.getByRole('button', { name: 'Ləğv et', exact: true }).click();
  flush(log, 'menecer');
  await page.context().close();
});

for (const email of ['baxis@shoomla.az', 'aqronom@shoomla.az']) {
  await step(`G5-17 ${email} reads`, async () => {
    log = await openAs(email);
    await openTab();
    show(`${email} today card`, await todayLine());
    show(`${email} write button`, await page.getByRole('button', { name: 'Davamiyyət yaz' }).count());
    await toMonth('2026-10');
    show(`${email} sheet crews`, (await sheet()).crews);
    show(`${email} overflow`, await overflow(page));
    flush(log, email);
    await page.context().close();
  });
}

await browser.close();
