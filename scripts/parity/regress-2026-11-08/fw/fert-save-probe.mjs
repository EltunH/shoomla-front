// Regression check 2026-11-08 (scratch): FW-07 behaviour row «12 kq, 4 h, «İşi tamamla» → saved with fertigation» on the
// app (mock Sİ-016), as gate/g1.mjs `save`, but dumps which fields still block the save (aria-invalid + their labels),
// the POST body and the journal row after it.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/regress-2026-11-08/fw/fert-save-probe.mjs [width] [fillAll]
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const fillAll = process.argv[3] === 'fillAll';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/field-work');
  const posts = [];
  p.on('request', (r) => {
    if (r.method() !== 'GET' && r.url().includes('/work-entries')) posts.push(`${r.method()} ${r.url().split('/v1')[1] ?? r.url()} ${r.postData() ?? ''}`.slice(0, 600));
  });
  await p.waitForTimeout(800);
  const clear = p.getByRole('button', { name: 'Təmizlə' });
  if (await clear.count()) await clear.first().click();
  await p.waitForTimeout(800);
  const row = p.locator('tr', { hasText: 'Sİ-016' }).first();
  await row.getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(900);
  const card = p.getByRole('dialog');
  await card.getByRole('checkbox', { name: /Suya gübrə \/ dərman qatılıb/ }).click();
  await p.waitForTimeout(700);
  await card.getByPlaceholder('məs. 250').fill('84');
  await card.getByPlaceholder('məs. 4').first().fill('4');
  await card.getByPlaceholder('sərf').first().fill('12');
  await p.waitForTimeout(600);
  const dump = () =>
    p.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      const invalid = [...d.querySelectorAll('[aria-invalid="true"]')].map((e) => {
        const lab = e.id ? d.querySelector(`label[for="${e.id}"]`)?.innerText : null;
        const near = e.closest('label, div')?.parentElement?.innerText?.split('\n').slice(0, 3).join(' / ');
        return `${e.tagName} ph=${e.placeholder ?? ''} val=${e.value ?? ''} label=${lab ?? ''} near=${(near ?? '').slice(0, 160)}`;
      });
      const errs = [...d.querySelectorAll('*')]
        .filter((e) => e.children.length === 0 && /Bu sahə məcburidir|məcburi/.test(e.innerText ?? ''))
        .map((e) => `${e.innerText} <- ${(e.parentElement?.parentElement?.innerText ?? '').split('\n').slice(0, 3).join(' / ').slice(0, 160)}`);
      return { invalid, errs };
    });
  await card.getByRole('button', { name: 'İşi tamamla' }).click();
  await p.waitForTimeout(1500);
  show('S1 after save click', { open: await card.count(), ...(await card.count() ? await dump() : {}), posts });
  if (fillAll && (await card.count())) {
    // Fill every empty required-looking input that is aria-invalid with a plausible value and retry once.
    // The person pickers («Tapşırıq verən», «Ödəyən»): type, then take the first option.
    for (const ph of await card.getByPlaceholder('işçi axtar…').all()) {
      await ph.click();
      await ph.fill('E');
      await p.waitForTimeout(400);
      const opt = p.getByRole('option').first();
      if (await opt.count()) await opt.click();
      else await ph.press('Enter');
      await p.waitForTimeout(300);
    }
    await p.waitForTimeout(500);
    await card.getByRole('button', { name: 'İşi tamamla' }).click();
    await p.waitForTimeout(1500);
    show('S2 after filling the invalid fields', { open: await card.count(), ...(await card.count() ? await dump() : {}), posts });
  }
  const r2 = p.locator('tr', { hasText: 'Sİ-016' }).first();
  if (await r2.count()) show('S3 row', (await r2.innerText()).replace(/\s*\n\s*/g, ' | '));
} finally {
  await browser.close();
}
