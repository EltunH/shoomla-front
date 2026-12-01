// Gate BG1a round 1, checker A: «+ Yeni vahid əlavə et» inside «Yeni material» (P:16533-16537: writes a catalogue row
// {name, short}, toast «Vahid əlavə olundu: {name} ({short})»): what opens, the duplicate «Kiloqram» / «kq», a new unit,
// and whether «Vahidlər» lists it after. Sahib, 1280, client-side navigation.
// Usage: node scripts/parity/gates/bg1a/A-units-inline-add.mjs
import { chromium, openApp } from '../../proto.mjs';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 600) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].map((d) => d.innerText.replace(/\s+/g, ' ').slice(0, 260)));
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast]')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()));
try {
  const p = await openApp(browser, '/registry/materials', 1280);
  await wait(p, 1500);
  const unitSelect = () => p.locator('[role=dialog]').last().locator('select').first();
  for (const [name, short] of [['Kiloqram', 'k2'], ['Kisə', 'ks']]) {
    await p.getByRole('button', { name: 'Yeni material' }).first().click(); await wait(p, 900);
    const value = await unitSelect().evaluate((s) => [...s.options].find((o) => o.text.startsWith('+ Yeni vahid'))?.value);
    await unitSelect().selectOption(value); await wait(p, 700);
    show(`after «+ Yeni vahid» (${name})`, await dialogs(p));
    const last = p.locator('[role=dialog]').last();
    const inputs = last.locator('input:visible');
    show('inputs', await inputs.evaluateAll((els) => els.map((e) => e.placeholder || e.name || e.getAttribute('aria-label'))));
    const nameIn = last.locator('input[placeholder^="yeni vahid adı"]');
    const shortIn = last.locator('input[placeholder^="qısaltma"]');
    await last.locator('input[placeholder="məs. Damcı borusu"]').fill(`Mat ${name}`);
    if (await nameIn.count()) {
      await nameIn.fill(name); await shortIn.fill(short); await wait(p, 900);
      show('note', await last.locator('p[role=status]').allInnerTexts());
      show('form before save', (await dialogs(p)).at(-1));
      await last.getByRole('button', { name: /^(Əlavə et|Yadda saxla)$/ }).last().click(); await wait(p, 1500);
      show(`saved ${name}`, { dialogs: await dialogs(p), toasts: await p.evaluate(() => [...document.querySelectorAll('[role=status],[role=alert]')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)), unitValue: await unitSelect().evaluate((s) => s.selectedOptions[0]?.text).catch(() => null) });
    }
    while (await p.locator('[role=dialog]').count()) { await p.keyboard.press('Escape'); await wait(p, 400); }
  }
  await p.evaluate(() => { history.pushState({}, '', '/registry/units'); dispatchEvent(new PopStateEvent('popstate')); });
  await wait(p, 1500);
  show('units rows', await p.evaluate(() => [...document.querySelectorAll('main tbody tr')].map((tr) => [...tr.querySelectorAll('td')].slice(0, 3).map((td) => td.innerText.trim()).join(' · ')).slice(9)));
} finally {
  await browser.close();
}
