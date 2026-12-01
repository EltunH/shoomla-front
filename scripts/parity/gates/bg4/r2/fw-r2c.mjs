// Gate BG4 round 2: what the user reads when the G-16 row check refuses (plan «Cərgələr» «0», «Tamamla» piece rows «0»):
// the visible error texts, their position against the field and the field's aria-describedby.
// Usage: node scripts/parity/gates/bg4/r2/fw-r2c.mjs [width] > scripts/parity/gates/bg4/r2/out/fw-r2c-<width>.txt
import { chromium, clearFilters, err, go, lines, openStubbed, pickFarm, setRules, show, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const page = await openStubbed(browser, '/field-work', width);
if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
await pickFarm(page, 'Quba Bağı');
await clearFilters(page);
console.log(`== width ${width} ==`);
const near = (field) =>
  field.evaluate((input) => {
    const r = input.getBoundingClientRect();
    const texts = [...document.querySelectorAll('[role=dialog] p, [role=dialog] [role=alert], [role=dialog] span, [role=dialog] div')]
      .filter((n) => n.children.length === 0 && n.offsetParent !== null && /Cərgə|cərgə nömrəsi|yazın/.test(n.innerText))
      .map((n) => {
        const b = n.getBoundingClientRect();
        return `${n.innerText.trim().slice(0, 140)} [dy ${Math.round(b.top - r.bottom)}, color ${getComputedStyle(n).color}]`;
      })
      .filter((t) => !/^\s*\[/.test(t));
    return { describedby: input.getAttribute('aria-describedby'), invalid: input.getAttribute('aria-invalid'), texts: texts.slice(0, 8) };
  });
await setRules(page, [{ method: 'POST', path: '^/v1/work-entries', status: 500, body: err('INTERNAL', 'gate') }]);
try {
  const drawer = page.getByRole('dialog', { name: 'Yeni əməliyyat' });
  await page.getByRole('button', { name: 'Yeni iş qeydi', exact: true }).click();
  await drawer.waitFor();
  await wait(page, 1500);
  const box = drawer.getByRole('combobox', { name: 'iş növü seçin', exact: true }).last();
  await box.click();
  await box.locator('xpath=..').getByRole('option', { name: 'Budama', exact: true }).click();
  await drawer.getByRole('button', { name: 'Sort: Bütün sortlar' }).click();
  await drawer.getByRole('button', { name: /^Golden/ }).click();
  await drawer.getByRole('button', { name: 'Bağla', exact: true }).last().click();
  const rows = drawer.getByRole('textbox', { name: /^cərgə/ });
  await rows.fill('0');
  await drawer.getByRole('button', { name: 'Yadda saxla', exact: true }).click();
  await wait(page, 1200);
  show('plan «0» field', await near(rows));
  await page.keyboard.press('Escape');
  await wait(page, 800);
} catch (e) {
  show('plan FAILED', String(e).split('\n')[0]);
}
try {
  await page.getByRole('row', { name: /Sİ-015/ }).getByRole('button', { name: 'Tamamla', exact: true }).click();
  const box = page.getByRole('dialog').last();
  await box.waitFor();
  await wait(page, 1500);
  await box.getByLabel('Axşam: faktiki kəmiyyət').fill('30');
  await box.getByRole('button', { name: /^Veriləcək/ }).click();
  await box.getByRole('combobox', { name: /Tapşırıq verən/ }).click();
  await box.getByRole('option', { name: 'Elşən Quliyev' }).first().click();
  const rows = box.getByLabel(/^Cərgələr/);
  await rows.fill('0');
  await box.getByRole('button', { name: 'İşi tamamla', exact: true }).click();
  await wait(page, 1500);
  show('piece «0» field', await near(rows));
  show('piece «0» dialog tail', lines(await box.innerText()).slice(-8));
} catch (e) {
  show('piece FAILED', String(e).split('\n')[0]);
}
await browser.close();
