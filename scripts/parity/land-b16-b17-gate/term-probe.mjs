// Gate land-b16-b17: the row card words on an orchard whose level-3 term is «Blok» (Şamaxı Bağı, f2k1 row 1).
import { chromium, openApp } from '../proto.mjs';
const browser = await chromium.launch();
const p = await openApp(browser, '/orchards/f2k1?row=1', 1280, 900);
await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
await p.getByText('Şamaxı Bağı', { exact: true }).last().click();
await p.getByTestId('row-card').waitFor();
await p.waitForTimeout(1200);
console.log(JSON.stringify((await p.getByTestId('row-card').innerText()).split('\n').filter(Boolean).slice(0, 16)));
console.log(JSON.stringify(await p.locator('nav[aria-label] ol').innerText()));
await browser.close();
