// Gate finance-crew-pay-names round 2: prototype Maya › Xərc-izahat searched «Əmək» on Quba Bağı: how many rows are
// field-work wage records («Əmək (avto — iş haqqı)», P:12563) and which docs.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-crewpay/r2/proto-maya.mjs
import { chromium, openFin, show } from '../../../fin-a/lib.mjs';

const browser = await chromium.launch();
try {
  const p = await openFin(browser, 1280, { tab: 'Maya', farm: 'Quba Bağı' });
  await p.waitForTimeout(800);
  await p.getByPlaceholder('axtar: tərəf, sənəd №, təsvir').first().fill('Əmək');
  await p.waitForTimeout(800);
  const t = (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
  const wage = [];
  t.forEach((x, i) => { if (x === 'Əmək (avto — iş haqqı)') wage.push(t[i - 2]); });
  show('M summary', t.find((x) => /qeyd · .* bölgü sətri/.test(x)));
  show('M wage rows (date · doc)', wage);
  show('M salary rows', t.filter((x) => x === 'Əmək (avto — iş haqqı) (maaş)').length);
} finally {
  await browser.close();
}
