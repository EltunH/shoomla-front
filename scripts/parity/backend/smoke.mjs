// Smoke run of the built screens against the local real backend (docs/process/REAL_BACKEND.md): log in once as the
// Owner, open each screen by client-side navigation (a reload would end the session, see REAL_BACKEND.md «Known
// failures»), and record every API answer >= 400 and every contract (Zod) error per screen. Read only: no form is sent.
// Usage: node scripts/parity/backend/smoke.mjs [appUrl] > scripts/parity/backend/out/smoke.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5180';
// The app calls its own origin; the Vite /v1 proxy forwards to the API (vite.config.ts).
const API = APP;
const SCREENS = [
  '/',
  '/orchards',
  '/plantings',
  '/field-work',
  '/materials',
  ...['income', 'opex', 'cash', 'cost-price', 'capex', 'shipments', 'storage-lots', 'write-offs'].map(
    (tab) => `/finance?tab=${tab}`,
  ),
  '/irrigation',
  ...['customers', 'suppliers', 'landowners', 'products', 'varieties', 'tasks', 'materials', 'units', 'losses']
    .concat(['categories', 'staff', 'workers', 'users', 'config'])
    .map((tab) => `/registry/${tab}`),
  '/alerts',
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
let current = 'login';
const found = new Map();
const note = (line) => {
  if (!found.has(current)) found.set(current, []);
  const list = found.get(current);
  if (!list.includes(line)) list.push(line);
};

const isApi = (url) => url.startsWith(`${API}/v1/`);
page.on('response', async (res) => {
  if (!isApi(res.url()) || res.status() < 400) return;
  const body = await res.json().catch(() => null);
  const err = body?.error;
  const where = res.url().slice(API.length).split('?')[0];
  const details = err?.details === undefined ? '' : ` ${JSON.stringify(err.details).slice(0, 200)}`;
  note(`${res.request().method()} ${where} -> ${res.status()} ${err?.code ?? ''}${err?.rule ? ` rule ${err.rule}` : ''} ${err?.message ?? ''}${details}`.trim());
});
// ERR_ABORTED is the query cancelled on unmount (StrictMode mounts twice in dev, and screen changes), not a failure.
page.on('requestfailed', (req) => {
  if (isApi(req.url()) && req.failure()?.errorText !== 'net::ERR_ABORTED') note(`${req.method()} ${req.url().slice(API.length)} -> network ${req.failure()?.errorText}`);
});
page.on('console', (msg) => {
  if (msg.type() !== 'error') return;
  const text = msg.text();
  if (text.includes('does not match the contract')) note(`CONTRACT ${text.split('\n')[0].slice(0, 300)}`);
  else if (!text.includes('Failed to load resource')) note(`console: ${text.split('\n')[0].slice(0, 200)}`);
});
page.on('pageerror', (e) => note(`pageerror: ${String(e).split('\n')[0]}`));

await page.goto(`${APP}/login`);
await page.locator('input[type=email]').fill('sahib@shoomla.az');
await page.locator('input[type=password]').fill('demo1234');
await page.locator('button[type=submit]').click();
await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 }).catch(() => note('login: still on /login after 15 s'));
await page.waitForTimeout(2500);

for (const path of SCREENS) {
  current = path;
  found.set(path, found.get(path) ?? []);
  await page.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await page.waitForTimeout(2500);
  const shown = await page.evaluate(() => window.location.pathname + window.location.search);
  if (shown !== path) note(`landed on ${shown}`);
  const alertText = await page
    .locator('[role=alert]')
    .allInnerTexts()
    .then((texts) => texts.map((t) => t.trim()).filter(Boolean).join(' | '))
    .catch(() => '');
  if (alertText) note(`on screen: ${alertText.slice(0, 200)}`);
}

current = 'reload';
found.set(current, []);
await page.reload();
await page.waitForTimeout(3000);
note(`after reload: ${await page.evaluate(() => window.location.pathname)}`);

for (const [screen, lines] of found) {
  console.log(`## ${screen}: ${lines.length === 0 ? 'works (no API error, no contract error)' : 'issues'}`);
  for (const line of lines) console.log(`  - ${line}`);
}
await browser.close();
