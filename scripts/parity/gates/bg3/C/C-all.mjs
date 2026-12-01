// Gate BG3 checker C: (1) the drawer date / age / lifespan states (plantings-drawer-save.md rows named by
// plantings-drawer-next.md D5) on a free run (Şamaxı «Alma bağı · 2-ci parsel» rows 1-2, so no banner greys the save);
// (2) the Sahib under «Bütün bağlar»: the write buttons on the list, the card and Sezonlar (view-only rule), the reads.
// Usage: node scripts/parity/gates/bg3/C/C-all.mjs [width] > scripts/parity/gates/bg3/C/out/C-all-<width>.txt
import { openApp } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const WRITE = /^(Yeni əkmə|\+ Əkmə|\+ Bu kvartal üzrə əkmə|Redaktə|İtki \/ köçür|Sil|Sezonu bağla|Yenidən aç|Yığım bitdi|Avtomatik|Bu sezondan məhsuldar|Yenidən əkin)$/;

const browser = await launch();
try {
  console.log(`== width ${width} ==`);
  const page = await openApp(browser, '/plantings', width, 900, 'sahib@shoomla.az');
  const reads = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (/^\/v1\/(plantings|seasons)/.test(url.pathname)) reads.push(`${r.method()} ${url.pathname}${url.search}`);
  });
  await wait(page, 1500);
  const pickFarm = async (name) => {
    await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
    await page.getByText(name, { exact: true }).last().click();
    await wait(page, 1800);
  };
  await pickFarm('Şamaxı Bağı');
  await page.getByRole('button', { name: 'Yeni əkmə', exact: true }).first().click();
  await wait(page, 1200);
  const d = page.getByRole('dialog');
  const save = d.getByRole('button', { name: 'Əkməni yarat', exact: true });
  const state = async (tag) => {
    await wait(page, 1500);
    show(tag, {
      disabled: await save.isDisabled(),
      bg: await save.evaluate((b) => getComputedStyle(b).backgroundColor),
      notes: (await d.locator('[role=note], [role=alert], [role=status], p.text-warning, p[class*=warning]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ')),
    });
  };
  await d.getByLabel('Parsel', { exact: true }).click();
  await d.getByRole('option', { name: 'Alma bağı · 2-ci parsel', exact: true }).click();
  await d.getByLabel('başlanğıc').first().fill('1');
  await d.getByLabel('son', { exact: true }).first().fill('2');
  await state('rows 1-2');
  const date = d.getByLabel(/Əkim tarixi/);
  for (const v of ['', '2030-01-01', '1985-01-01', '2024-03-15']) {
    await date.fill(v);
    await state(`date «${v}»`);
  }
  const age = d.getByLabel(/Ağac(ın)? yaşı/).first();
  for (const v of ['-3', '2.7', '0', '3']) {
    await age.fill(v);
    await state(`age «${v}»`);
  }
  const life = d.getByLabel(/Məhsuldar ömür/);
  for (const v of ['0', '2.5', '20', '']) {
    await life.fill(v);
    await state(`lifespan «${v}»`);
  }
  await page.keyboard.press('Escape');
  await wait(page, 600);

  reads.length = 0;
  await pickFarm('Bütün bağlar');
  const buttons = async () =>
    (await page.getByRole('button').allInnerTexts()).map((t) => t.trim()).filter((t) => WRITE.test(t));
  show('all: headings', await page.getByRole('heading').allInnerTexts());
  show('all: write buttons (page)', await buttons());
  const fuji = page.getByRole('button', { name: /^Fuji/ }).first();
  const row = page.locator('main li').filter({ hasText: '1-ci kvartal' }).first();
  if (await row.count()) {
    await row.click();
    await wait(page, 1500);
    show('all: url after row click', new URL(page.url()).search);
    if (await fuji.count()) {
      await fuji.click();
      await wait(page, 800);
    }
    show('all: write buttons (card)', await buttons());
  }
  const manage = page.getByRole('button', { name: 'İdarə et ›' });
  show('all: İdarə et count', await manage.count());
  if (await manage.count()) {
    await manage.first().click();
    await wait(page, 1500);
    show('all: write buttons (Sezonlar)', await buttons());
    show('all: year inputs enabled', await page.getByRole('spinbutton').evaluateAll((els) => els.filter((e) => !e.disabled).length));
  }
  show('all: reads', [...new Set(reads)]);
  show('overflow', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
} finally {
  await browser.close();
}
