// S3 B11d2 gate G-4 (owner Q93 a): Menecer writes tara receipts without finance write: no money toggle in alış /
// satış / qaldı, a satış or qaldı save writes the receipt alone. Usage: node scripts/parity/s3-b11/money-app-manager.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, '/materials', width, 900, 'menecer@shoomla.az');
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await p.waitForTimeout(700);
  const d = p.getByRole('dialog', { name: 'Tara qəbzi' });
  for (const kind of ['alis', 'satis', 'qaldi']) {
    await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
    await d.getByTestId('tara-balance').waitFor();
    await d.getByRole('combobox', { name: 'Qəbz növü' }).selectOption(kind);
    await d.getByLabel(/^Say/).fill('1');
    const place = kind === 'satis' ? /^Hara\b/ : kind === 'qaldi' ? /^Haradan/ : null;
    if (place) {
      await d.getByRole('combobox', { name: place }).click();
      await d.getByRole('option', { name: 'Bakı Marketləri ASC' }).click();
    }
    await p.waitForTimeout(800);
    show(`${kind} switches / amount`, [await d.getByRole('switch').count(), await d.getByLabel('Cəm məbləğ (₼)').count()]);
    if (kind === 'alis') { await d.getByRole('button', { name: 'İmtina' }).click(); continue; }
    await d.getByRole('button', { name: 'Qəbzi yaz' }).click();
    await p.waitForTimeout(900);
    show(`${kind} saved`, { url: new URL(p.url()).pathname, toasts: await p.evaluate(() => [...document.querySelectorAll('[role=status]')].map((e) => e.innerText.replace(/\n+/g, ' '))), dialogs: await p.getByRole('dialog').count() });
  }
} finally {
  await browser.close();
}
