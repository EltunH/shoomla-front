// S3 B12b gate round 1: does the land list «Meyvə · Sort» cell and band follow a planting write made in Əkmələr?
// Opens /orchards (list cached), goes to /plantings by the nav link, deletes one planting of a parcel, comes back by
// the nav link within the 30 s staleTime and prints that parcel's row (first desktop row whose label matches) before,
// right after, and after 31 s away (a refetch on mount) - the last read is the backend's answer.
// Usage: node scripts/parity/s3-b12/gate-b12b-stale.mjs [width] [parcel label] [variety] [login]
//   defaults: 1280 «1-ci kvartal» «Golden» sezon (Sezon Bağı f4k1, a planting with no work entry)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const label = process.argv[3] ?? '1-ci kvartal';
const variety = process.argv[4] ?? 'Golden';
const login = process.argv[5] ?? 'sezon';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

const rowOf = (p) =>
  p.evaluate((label) => {
    const row = [...document.querySelectorAll('main tr')].find((tr) => tr.innerText.trim().startsWith(label));
    if (!row) return null;
    const band = row.querySelector('[data-testid="variety-band"]');
    return {
      text: row.children[1]?.innerText.trim(),
      band: band ? [...band.children].map((s) => `${getComputedStyle(s).flexGrow}:${getComputedStyle(s).backgroundColor}`) : null,
    };
  }, label);

try {
  const p = await openApp(browser, '/orchards', width, 900, `${login}@shoomla.az`);
  await p.waitForTimeout(1500);
  const t0 = Date.now();
  show('before', await rowOf(p));
  await p.locator('a[href="/plantings"]').first().click();
  await p.waitForTimeout(1500);
  // The parcel row of the Əkmələr list that names the variety (its groups run in another order than the land list).
  await p.locator('main').getByText(new RegExp(`^${variety}( · |$)`)).first().click({ force: true }); // the row label button overlays the row
  await p.waitForTimeout(800);
  // Open the planting card of that variety, then «Sil».
  await p.locator('li button', { hasText: variety }).first().click();
  await p.waitForTimeout(500);
  await p.getByRole('button', { name: 'Sil', exact: true }).first().click();
  await p.waitForTimeout(1200);
  const dialog = p.getByRole('dialog');
  show('dialog', (await dialog.count()) ? (await dialog.innerText()).slice(0, 300) : 'none');
  await dialog.getByRole('button', { name: 'Sil', exact: true }).click();
  await p.waitForTimeout(1500);
  show('toasts', await p.locator('[data-sonner-toast], [role="status"]').allInnerTexts());
  await p.locator('a[href="/orchards"]').first().click();
  await p.waitForTimeout(1500);
  show(`after (${Math.round((Date.now() - t0) / 1000)} s after the first read)`, await rowOf(p));
  // The mock db lives in the page, so no reload: leave, wait past the staleTime, come back (a refetch on mount).
  await p.locator('a[href="/plantings"]').first().click();
  await p.waitForTimeout(31_000);
  await p.locator('a[href="/orchards"]').first().click();
  await p.waitForTimeout(2000);
  show('after 31 s away', await rowOf(p));
} finally {
  await browser.close();
}
