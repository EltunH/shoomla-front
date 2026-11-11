// Gate S3 B11d1 (round 1) on the app: is «Bu tara növündə seçiləcək balans yoxdur» (a type without holders) reachable
// live? Every farm of the Sahib, kinds qayit / qaldi / itki, every type of the list.
// Usage: node scripts/parity/s3-b11/gate-receipt-app-noholder.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 600) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });

try {
  const p = await openApp(browser, '/materials', width);
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 900);
  for (const farm of ['Quba Bağı', 'Şamaxı Bağı']) {
    await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
    await p.getByText(farm, { exact: true }).last().click();
    await wait(p, 1000);
    await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
    await dialog(p).getByTestId('tara-balance').waitFor();
    await dialog(p).getByLabel(/^Say/).fill('1');
    for (const k of ['qayit', 'qaldi', 'itki']) {
      await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption(k);
      await wait(p);
      const labels = await dialog(p).getByRole('combobox', { name: /^Tara növü/ }).evaluate((s) => [...s.options].map((o) => o.text));
      for (const label of labels) {
        await dialog(p).getByRole('combobox', { name: /^Tara növü/ }).selectOption({ label });
        await wait(p);
        show(`${farm} ${k} ${label}`, await p.evaluate(() => { const c = [...document.querySelectorAll('[role=dialog]')].at(-1); return { from: !!c.querySelector('input[role=combobox][placeholder="yer/tərəf axtar…"]') && [...c.querySelectorAll('label')].some((l) => /^Haradan/.test(l.innerText)), error: c.querySelector('[role=alert]')?.innerText.trim() ?? null }; }));
      }
    }
    await dialog(p).getByRole('button', { name: 'İmtina' }).click();
    await wait(p);
  }
} finally {
  await browser.close();
}
