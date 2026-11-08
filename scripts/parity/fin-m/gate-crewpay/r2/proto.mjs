// Gate finance-crew-pay-names round 2, prototype side (owner data, read only).
//   L  Məsrəf list rows of wage records: MS-041 (plain day wage), MS-042 (line with sort Gala, rows 46-50), MS-079
//      (crew piece note), on Quba Bağı; MS-085 (129,5 ₼) on QA-SEZON; the search «Sİ-038»; the record detail of MS-041.
//   S  Sərmayə row SR-001 (void in the export, read as is).
//   M  Maya dəyəri › Xərc-izahat searched «Əmək»: the wage rows (P:12563 desc «Əmək (avto — iş haqqı)»).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-crewpay/r2/proto.mjs [width]
import { chromium, openFin, finTab, finFarm, modal, show } from '../../../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const rowsOf = (p) =>
  p.locator('main tr.agri-row').evaluateAll((rs) => rs.map((r) => r.innerText.replace(/\s+/g, ' ').trim()));
const search = async (p, placeholder, q) => {
  const box = p.getByPlaceholder(placeholder).first();
  await box.fill(q);
  await p.waitForTimeout(600);
};

const browser = await chromium.launch();
try {
  const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
  const all = await rowsOf(p);
  for (const doc of ['MS-041', 'MS-079']) show(`L Məsrəf ${doc}`, all.filter((x) => x.includes(doc)));
  await search(p, 'axtar: tərəf, sənəd №, təsvir, məbləğ…', 'MS-042');
  show('L Məsrəf MS-042 (searched)', await rowsOf(p));
  await search(p, 'axtar: tərəf, sənəd №, təsvir, məbləğ…', 'Sİ-038');
  show('L search «Sİ-038»', (await rowsOf(p)).map((x) => x.slice(0, 120)));
  await search(p, 'axtar: tərəf, sənəd №, təsvir, məbləğ…', 'işə görə');
  show('L search «işə görə»', (await rowsOf(p)).map((x) => x.slice(0, 120)));
  await search(p, 'axtar: tərəf, sənəd №, təsvir, məbləğ…', '');
  const row = p.locator('main tr.agri-row', { hasText: 'MS-041' }).first();
  await row.click();
  await p.waitForTimeout(700);
  const m = await modal(p);
  show('L MS-041 detail', m?.text ?? 'no modal');
  if (m) {
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    const close = p.getByRole('button', { name: 'Bağla', exact: true });
    if (await close.count()) await close.last().click().catch(() => {});
    await p.waitForTimeout(300);
  }

  await finTab(p, 'Sərmayə');
  show('S Sərmayə SR-001', (await rowsOf(p)).filter((x) => x.includes('SR-001')));

  await finTab(p, 'Maya');
  await p.waitForTimeout(800);
  await search(p, 'axtar: tərəf, sənəd №, təsvir', 'Əmək');
  const mx = (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
  const i = mx.findIndex((x) => /Xərc-izahat — qeyd-qeyd/.test(x));
  show('M Xərc-izahat «Əmək» (first lines)', i >= 0 ? mx.slice(i, i + 40) : 'no section');
  show('M rows with «avto — iş haqqı»', mx.filter((x) => /avto — iş haqqı/.test(x)).length);

  await finFarm(p, 'QA-SEZON');
  await finTab(p, 'Məsrəf');
  await search(p, 'axtar: tərəf, sənəd №, təsvir, məbləğ…', 'MS-085');
  show('L QA-SEZON Məsrəf MS-085 (searched)', await rowsOf(p));
} finally {
  await browser.close();
}
