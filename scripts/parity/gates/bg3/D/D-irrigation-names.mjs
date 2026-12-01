// Gate BG3 round 1, checker D: a reader outside the BW2 reader map. The irrigation journal names a log's responsible
// employee by id from the staff list (`useFarmLookups.personName`). Per width, as the Sahib: read the journal lines
// that name «məsul», delete employee emp-f1-1 (responsible of the seed log il-f1-2, f1k4, 19.10.2026) through the
// app's API, open the journal again in the same page and read the same lines.
// Usage: node scripts/parity/gates/bg3/D/D-irrigation-names.mjs > scripts/parity/gates/bg3/D/out/D-irrigation-names.txt
import { openApp } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const API = 'http://localhost:3000/v1';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

async function go(page, path) {
  await page.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1200);
}

async function respLines(page) {
  const tab = page.getByRole('tab', { name: 'Jurnal' }).or(page.getByRole('button', { name: 'Jurnal', exact: true }));
  if (await tab.count()) {
    await tab.first().click();
    await page.waitForTimeout(1200);
  }
  return journalLines(page);
}

const journalLines = (page) =>
  page.evaluate(() =>
    document.body.innerText.split('\n').filter((line) => /məsul/i.test(line)),
  );

async function run(browser, width) {
  const page = await openApp(browser, '/registry/units', width);
  let auth = null;
  page.on('request', (request) => {
    const header = request.headers().authorization;
    if (header && request.url().startsWith(API)) auth = header;
  });
  await go(page, '/registry/customers');
  const people = await page.evaluate(
    async ([url, header]) => (await (await fetch(url, { headers: { Authorization: header } })).json()).data,
    [`${API}/employees?farmId=f1`, auth],
  );
  const person = people.find((row) => row.id === 'emp-f1-1');
  const deleted = await page.evaluate(
    async ([url, header]) => (await fetch(url, { method: 'DELETE', headers: { Authorization: header } })).status,
    [`${API}/employees/emp-f1-1?farmId=f1`, auth],
  );
  await go(page, '/irrigation');
  show(`${width} after delete`, {
    person: person?.name ?? null,
    deleted,
    lines: await respLines(page),
    overflow: await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth),
  });
  await page.context().close();
}

async function before(browser, width) {
  const page = await openApp(browser, '/irrigation', width);
  await page.waitForTimeout(1200);
  show(`${width} before delete`, await respLines(page));
  await page.context().close();
}

const browser = await launch();
try {
  for (const width of [1280, 390]) {
    await before(browser, width);
    await run(browser, width);
  }
} finally {
  await browser.close();
}
