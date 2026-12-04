// Group AM slice AM5: the builder's own live run of the fuel count tolerance row (Reyestr › Tənzimləmələr) and the
// Texnika alerts it drives. ONE login, in-app navigation only (history push + popstate: no reload, a reload ends a
// real-backend session, BR-02). With [write] the run saves that tolerance, reads the Texnika alerts again and sets the
// value back to what it read first (one write and its restore).
// Usage: node scripts/parity/am/am5-texnika-app.mjs [appUrl] [width] [login] [write] > out/am5-app-<mock|real>-<width>-<login>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const login = process.argv[4] ?? 'sahib@shoomla.az';
const write = process.argv[5] ?? null;
const FUEL = 'Yanacaq sayım toleransı (%)';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
const reqs = [];
const bad = [];
page.on('response', async (r) => {
  const u = new URL(r.url());
  if (!u.pathname.startsWith('/v1/')) return;
  const method = r.request().method();
  if (u.pathname === '/v1/farm-settings' && method === 'PATCH') {
    reqs.push(`${method} ${u.pathname} ${r.status()} ${r.request().postData()}`);
  } else if (u.pathname === '/v1/alerts' && u.searchParams.get('category') === 'MACHINERY') {
    const body = await r.json().catch(() => null);
    const rows = Array.isArray(body?.data) ? body.data : [];
    reqs.push(
      `${method} ${u.pathname}?${u.search.slice(1)} ${r.status()} ${JSON.stringify(
        rows.map((row) => `${row.code}|${row.severity}|${row.machineId ?? row.tankId}`),
      )}`,
    );
  } else if (r.status() >= 400) bad.push(`${r.status()} ${method} ${u.pathname}`);
});
page.on('console', (m) => {
  if (m.type() === 'error' || /contract|zod/i.test(m.text())) bad.push(m.text().split('\n')[0].slice(0, 200));
});
const flush = (tag) => {
  show(`${tag} requests`, reqs.splice(0));
  if (bad.length) show(`${tag} errors`, bad.splice(0));
};
const go = async (path) => {
  await page.evaluate((p) => {
    window.history.pushState({}, '', p);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
};
/** The tolerance row: label, input value / disabled, any «tezliklə» wrapper, the box. */
const fuelRow = () =>
  page.evaluate((label) => {
    const input = document.querySelector(`input[aria-label="${label}"]`);
    const text = [...document.querySelectorAll('*')].find(
      (e) => e.children.length === 0 && e.textContent === label,
    );
    const row = (input ?? text)?.closest('div.flex, [class*="border-b"]')?.parentElement;
    const r = input?.getBoundingClientRect();
    return {
      input: input
        ? { value: input.value, disabled: input.disabled, box: `${Math.round(r.width)}x${Math.round(r.height)}` }
        : null,
      soonWrapper: !!input?.closest('span.cursor-not-allowed'),
      rowText: row?.innerText.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 4) ?? null,
      overflow: `${document.documentElement.scrollWidth}/${window.innerWidth}`,
    };
  }, FUEL);
/** The Texnika chip and its rows as shown. */
const texnika = async (tag) => {
  const chip = page.getByRole('button', { name: /^Texnika · \d+$/ });
  show(`${tag} chip`, await chip.first().innerText());
  await chip.first().click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(600);
  show(
    `${tag} rows`,
    await page.evaluate(() =>
      [...(document.querySelector('[aria-label="Siqnallar"]')?.querySelectorAll('li') ?? [])].map((li) =>
        li.innerText.split('\n').map((l) => l.trim()).filter(Boolean).join(' | '),
      ),
    ),
  );
  await chip.first().click();
};

await step('login', async () => {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(login);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
});
show('width', width);
show('login', login);
flush('start');
let first = null;
await step('settings', async () => {
  await go('/registry/config');
  const row = await fuelRow();
  first = row.input?.value ?? null;
  show('S fuel row', row);
});
flush('settings');
await step('alerts', async () => {
  await go('/alerts');
  await texnika('A before');
});
flush('alerts');
if (write && first !== null) {
  const save = async (value) => {
    await go('/registry/config');
    const input = page.getByRole('textbox', { name: FUEL });
    await input.fill(value);
    const answered = page.waitForResponse(
      (r) => r.url().includes('/v1/farm-settings') && r.request().method() === 'PATCH',
      { timeout: 10000 },
    );
    await input.press('Enter');
    await answered;
    await page.getByText('Yadda saxlanıldı').first().waitFor({ timeout: 8000 });
    await page.waitForTimeout(500);
    show(`S saved ${value}`, await fuelRow());
  };
  await step(`write ${write}`, () => save(write));
  flush('write');
  await step('alerts after', async () => {
    await go('/alerts');
    await texnika('A after');
  });
  flush('alerts after');
  await step(`restore ${first}`, () => save(first));
  flush('restore');
}
await browser.close();
