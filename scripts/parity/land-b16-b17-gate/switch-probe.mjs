// Gate land-b16-b17: does an open row card survive an orchard switch and back (land-detail-switch I-5, P:10601)?
import { chromium, openApp } from '../proto.mjs';
const browser = await chromium.launch();
const p = await openApp(browser, '/orchards/f1k1?row=3', 1280, 900);
await p.getByTestId('row-card').waitFor();
const farm = async (name) => {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(1500);
};
await farm('Şamaxı Bağı');
console.log('after switch', p.url(), 'card', await p.getByTestId('row-card').count());
await farm('Quba Bağı');
console.log('after switch back', p.url(), 'card', await p.getByTestId('row-card').count());
await farm('Bütün bağlar');
console.log('Bütün bağlar', p.url(), 'card', await p.getByTestId('row-card').count(), 'buttons', await p.locator('[data-testid="row-card"] button').count());
await browser.close();
