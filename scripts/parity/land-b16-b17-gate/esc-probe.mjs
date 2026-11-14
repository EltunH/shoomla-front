// Gate land-b16-b17: Escape / outside click on the row card «Anbara qaytar» dialog (built in B15b; the dialog stays open).
import { chromium, openApp } from '../proto.mjs';
const b = await chromium.launch();
const p = await openApp(b, '/orchards/f1k1?row=1', 1280, 900);
await p.getByTestId('row-material').first().waitFor();
await p.locator('[data-testid="row-material"]').filter({ hasText: 'Tros' }).getByRole('button', { name: 'Anbara qaytar' }).click();
await p.getByRole('dialog').waitFor(); await p.waitForTimeout(400);
await p.keyboard.press('Escape'); await p.waitForTimeout(600);
console.log('dialogs after Escape', await p.getByRole('dialog').count());
await p.mouse.click(5, 5); await p.waitForTimeout(600);
console.log('dialogs after outside', await p.getByRole('dialog').count());
console.log(await p.locator('[data-testid="row-material"]').filter({ hasText: 'Məftil' }).getByRole('button').allInnerTexts());
await b.close();
