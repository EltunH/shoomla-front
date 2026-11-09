// S3 B1 «+ İlkin qalıq» in the app (dev server 5173, MSW): the same reads as proto.mjs / styles.mjs, for the
// side-by-side check. Usage: node scripts/parity/s3-b1/app.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const context = await browser.newContext({ viewport: { width, height: 900 } });
const p = await context.newPage();
await p.goto('http://localhost:5173/finance?tab=cash');
await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1000);
const css = (loc, props) =>
  loc.first().evaluate((e, props) => {
    const c = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    const o = { text: e.innerText?.trim().slice(0, 60), w: Math.round(r.width), h: Math.round(r.height) };
    for (const k of props) o[k] = c[k];
    return o;
  }, props);
const BOX = ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderTopWidth', 'borderRadius', 'padding', 'lineHeight', 'minHeight', 'cursor'];
const dialog = () => p.getByRole('dialog');

await p.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
await p.waitForTimeout(500);
const btn = p.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).first();
show('A-1 button', await css(btn, BOX));
show('A-1 title', await btn.getAttribute('title'));
await btn.click();
await p.waitForTimeout(500);
show('A-2 card', await css(dialog(), [...BOX, 'maxWidth']));
show('A-2 title', await css(dialog().getByRole('heading').first(), BOX));
show('A-2 text', await css(dialog().getByText(/^Sistemdən əvvəlki borc\./), BOX));
show('A-2 x', await css(dialog().getByRole('button', { name: 'Bağla' }).first(), BOX));
show('A-3 label', await css(dialog().getByText('İstiqamət', { exact: true }), BOX));
show('A-3 toggle on', await css(dialog().getByRole('button', { name: 'Bizə borcludur' }), BOX));
show('A-3 toggle off', await css(dialog().getByRole('button', { name: 'Biz borcluyuq' }), BOX));
show('A-4 select', await css(dialog().getByRole('combobox'), BOX));
show('A-4 amount', await css(dialog().getByPlaceholder('məs. 1 250,50'), BOX));
show('A-5 error', await css(dialog().getByText('Tərəfi seçin', { exact: true }), BOX));
show('A-6 close', await css(dialog().getByRole('button', { name: 'Bağla' }).last(), BOX));
show('A-6 save', await css(dialog().getByRole('button', { name: 'Yaz', exact: true }), BOX));
await p.keyboard.press('Escape');
await p.waitForTimeout(200);
show('A-12 escape keeps', await dialog().isVisible());
await dialog().getByRole('combobox').selectOption({ label: 'Aaf Meyvə MMC' });
await dialog().getByPlaceholder('məs. 1 250,50').fill('12,345');
await p.waitForTimeout(200);
show('A-6 save valid', await css(dialog().getByRole('button', { name: 'Yaz', exact: true }), BOX));
await dialog().getByRole('button', { name: 'Yaz', exact: true }).click();
await p.waitForTimeout(800);
show('A-7 list head', await css(dialog().getByText('BU BAĞIN İLKİN QALIQLARI', { exact: true }), BOX));
show('A-7 row sub', await css(dialog().getByText(/^bizə borcludur · /), BOX));
show('A-7 row amount', await css(dialog().getByText('12,35 ₼', { exact: true }), BOX));
show('A-7 row cancel', await css(dialog().getByRole('button', { name: 'Ləğv', exact: true }), BOX));
show('A-7 form after save', { party: await dialog().getByRole('combobox').inputValue(), amount: await dialog().getByPlaceholder('məs. 1 250,50').inputValue() });
await dialog().getByRole('button', { name: 'Ləğv', exact: true }).click();
await p.waitForTimeout(300);
show('A-8 cancel title', await css(dialog().getByText(/^Ləğv: /), BOX));
show('A-8 cancel warn', await css(dialog().getByText(/^Bu qalığa artıq ödəniş/), BOX));
show('A-8 confirm', await css(dialog().getByRole('button', { name: 'Ləğv et', exact: true }), BOX));
await dialog().getByRole('button', { name: 'Geri', exact: true }).click();
await dialog().getByRole('button', { name: 'Bağla' }).last().click();
await p.waitForTimeout(600);
show('A-9 Aaf row', await p.getByRole('button', { name: /Aaf Meyvə MMC/ }).filter({ visible: true }).first().evaluate((e) => e.closest('li, [role="listitem"], div')?.innerText.replace(/\s+/g, ' ').slice(0, 120)).catch(() => 'not found'));
await browser.close();
