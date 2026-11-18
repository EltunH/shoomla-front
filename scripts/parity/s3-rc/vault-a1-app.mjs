// Vault fix A1 (3.10-registry.md:52-58, footnote ¹ :67 Menecer S = YOX): the Manager writes the catalogue tabs but never
// sees «Sil». Logs in as menecer@ (or the e-mail given), opens «Vahidlər» (user row «test»: detail + pencil modal) and
// «Məhsullar» (user row «Fındıq»: pencil modal; user category chip «Sirf test ucun»: pencil and ×), and prints the
// buttons of each dialog / chip. One context per tab, only clicks after the login.
// Usage: node scripts/parity/s3-rc/vault-a1-app.mjs [width=1280] [email=menecer@shoomla.az]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'menecer@shoomla.az';
const phone = width < 768;
// The row pencil «Redaktə et: X»; a phone card's «Redaktə» button.
const pencil = phone ? /^Redaktə$/ : /Redaktə et/;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

const holder = (p, name) =>
  phone
    ? p.locator('main ul[aria-label] > li').filter({ hasText: name }).first()
    : p.locator('main tbody tr').filter({ hasText: name }).first();
const buttonsOf = (p) =>
  p.evaluate(() => {
    const card = [...document.querySelectorAll('[role="dialog"]')].filter((e) => e.getClientRects().length).at(-1);
    return card ? [...card.querySelectorAll('button')].map((b) => b.innerText.trim() || b.getAttribute('aria-label')).filter(Boolean) : null;
  });
const closeDialog = async (p) => {
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
};

try {
  const units = await openApp(browser, '/registry/units', width, 900, email);
  await holder(units, 'test').waitFor();
  // A phone card opens from its first button (the card text), a table row from the name button.
  await (phone
    ? holder(units, 'test').locator('button').first()
    : holder(units, 'test').getByRole('button', { name: 'test', exact: true })
  ).click();
  await units.waitForTimeout(300);
  show('units.detail[test].buttons', await buttonsOf(units));
  await closeDialog(units);
  await holder(units, 'test').getByRole('button', { name: pencil }).click();
  await units.waitForTimeout(300);
  show('units.pencil[test].buttons', await buttonsOf(units));
  show('units.hScroll', await units.evaluate(() => document.documentElement.scrollWidth > window.innerWidth));
  await units.context().close();

  const products = await openApp(browser, '/registry/products', width, 900, email);
  await holder(products, 'Fındıq').waitFor();
  show(
    'products.chip[Sirf test ucun].buttons',
    await products.evaluate(() =>
      [...document.querySelectorAll('main [role="group"] button')]
        .map((b) => b.getAttribute('aria-label'))
        .filter((label) => label && label.includes('Sirf test ucun')),
    ),
  );
  await holder(products, 'Fındıq').getByRole('button', { name: pencil }).click();
  await products.waitForTimeout(300);
  show('products.pencil[Fındıq].buttons', await buttonsOf(products));
  await products.context().close();
} finally {
  await browser.close();
}
