// Gate BG1a closeout G-39: the Sərmayə drawer's quick add note («Oxşar ad var») after a hand pick in the same picker
// (the gate's R2-catalogs.mjs `quick` part runs the hand pick on Məsrəf only). App only (the prototype has no note).
// Usage: node scripts/parity/gates/closeout/g39-capex.mjs [width=1280]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const writes = [];
try {
  const p = await openApp(browser, '/finance?tab=capex', width, 900, 'sahib@shoomla.az');
  p.on('request', (r) => {
    if (r.url().includes('/v1/') && r.method() !== 'GET' && !/preview/.test(r.url())) writes.push(`${r.method()} ${new URL(r.url()).pathname} ${r.postData() ?? ''}`.slice(0, 160));
  });
  await p.waitForTimeout(1300);
  await p.getByRole('button', { name: 'Sərmayə əlavə et', exact: true }).first().click();
  await p.waitForTimeout(1100);
  const dlg = p.locator('[role="dialog"]').last();
  const inp = p.getByPlaceholder('kateqoriya axtar və seçin…').first();
  const state = async () => ({
    value: await inp.inputValue(),
    note: (await dlg.getByRole('status').allInnerTexts()).filter((t) => /Oxşar/.test(t)),
    buttons: await dlg.getByRole('button', { name: /^(Mövcudu seç|Yenisini yaz)$/ }).count(),
    writes: [...writes],
  });
  await inp.click();
  await inp.fill('Quyu / su infrastrukturu.');
  await p.waitForTimeout(500);
  await p.getByText(/«Quyu \/ su infrastrukturu\.».*yeni kateqoriya kimi əlavə et/).first().click();
  await p.waitForTimeout(800);
  show('after quick add «Quyu / su infrastrukturu.»', await state());
  await inp.click();
  await inp.fill('Texnika');
  await p.waitForTimeout(500);
  await p.locator('[role="listbox"] [role="option"]').filter({ hasText: /^Texnika/ }).first().click();
  await p.waitForTimeout(500);
  show('after hand pick «Texnika …»', await state());
  show('overflow', await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
} finally {
  await browser.close();
}
