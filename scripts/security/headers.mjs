// The security headers of the image's nginx (nginx.conf), against a container or any server of the built app on this machine,
// and the app under them in Chromium: no Content-Security-Policy violation at start, at sign-in and at an Excel import.
// Usage: node scripts/security/headers.mjs http://127.0.0.1:8095   (a build with VITE_API_MOCKING=true)
import { createServer } from 'node:http';
import { chromium } from '@playwright/test';
import { check, finish, localOnly } from './lib.mjs';

const site = localOnly(process.argv[2] ?? 'http://127.0.0.1:8095');
for (const path of ['/', '/finance?tab=cash', '/parol-teyin-et?token=x']) {
  const { headers } = await fetch(site + path);
  const policy = headers.get('content-security-policy') ?? '';
  check(
    `${path}: scripts of this origin only, no framing, no plugins, no foreign base`,
    ["script-src 'self'", "frame-ancestors 'none'", "object-src 'none'", "base-uri 'none'"].every(
      (part) => policy.includes(part),
    ),
    policy,
  );
  check(
    `${path}: nosniff, no Referer, no-cache`,
    headers.get('x-content-type-options') === 'nosniff' &&
      headers.get('referrer-policy') === 'no-referrer' &&
      headers.get('cache-control') === 'no-cache',
  );
  check(
    `${path}: no server version`,
    !/\d/.test(headers.get('server') ?? ''),
    headers.get('server') ?? '',
  );
}
const asset = (await (await fetch(site)).text()).match(/\/assets\/[^"]+\.js/)[0];
check(
  'an asset: nosniff',
  (await fetch(site + asset)).headers.get('x-content-type-options') === 'nosniff',
);
check(
  'the build manifest is not served',
  (await fetch(`${site}/.vite/manifest.json`)).status === 404,
);
check('a missing asset is a 404', (await fetch(`${site}/assets/none.js`)).status === 404);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const violations = [];
  const referers = [];
  page.on(
    'console',
    (message) =>
      /Content Security Policy|Refused to/.test(message.text()) &&
      violations.push(message.text().slice(0, 220)),
  );
  page.on('request', async (request) =>
    referers.push((await request.allHeaders().catch(() => ({}))).referer ?? ''),
  );
  await page.goto(`${site}/parol-teyin-et?token=BS6SECRETTOKEN`);
  await page.waitForLoadState('networkidle');
  check(
    'the link page: its token is in no Referer',
    !referers.some((value) => value.includes('BS6SECRETTOKEN')),
  );
  await page.goto(`${site}/registry/suppliers`);
  await page.locator('input[type=email]').fill('sahib@shoomla.az');
  await page.locator('input[type=password]').fill('demo1234');
  await page.locator('button[type=submit]').click();
  await page.locator('input[type=password]').waitFor({ state: 'detached' });
  await page.waitForLoadState('networkidle');
  check('the app starts and signs in under the policy', !page.url().includes('login'), page.url());
  // The spreadsheet reader may start its worker from a blob: it must still read a file (any bytes reach it here).
  const reader = await page.evaluate(() =>
    new Promise((resolve) => {
      const worker = new Worker(
        URL.createObjectURL(new Blob(['postMessage(1)'], { type: 'text/javascript' })),
      );
      worker.onmessage = () => resolve('runs');
      worker.onerror = () => resolve('refused');
    }).catch(() => 'refused'),
  );
  check('a blob worker (Excel import) runs', reader === 'runs', reader);
  // The API takes its cookie routes only with the app's Origin: no-referrer must not turn it into `null`.
  const origins = [];
  const policy = (await fetch(site)).headers.get('referrer-policy') ?? '';
  const echo = createServer((request, response) => {
    if (request.method === 'POST') origins.push(request.headers.origin);
    response.writeHead(200, { 'Content-Type': 'text/html', 'Referrer-Policy': policy }).end('ok');
  });
  await new Promise((resolve) => echo.listen(0, resolve));
  const own = `http://127.0.0.1:${echo.address().port}`;
  const plain = await browser.newPage();
  await plain.goto(own);
  await plain.evaluate(
    (urls) =>
      Promise.allSettled(urls.map((url) => fetch(url, { method: 'POST', credentials: 'include' }))),
    ['/', own.replace('127.0.0.1', 'localhost')],
  );
  await plain.close();
  echo.close();
  echo.closeAllConnections();
  check(
    'under this policy a POST carries the Origin, to this and to another origin',
    origins.length === 2 && origins.every((value) => value === own),
    origins,
  );
  check('no policy violation', violations.length === 0, violations);
} finally {
  await browser.close();
}
finish();
