// Gate F3 (finance-supplier-advance) on the prototype: the «Alacaq — kənar» party detail of a non-customer holding our
// advance, with the owner's data changed in memory for this run only. Variants:
//   base      Quba Bağı, AgroKimya MMC as exported (6 030 ₼ advance);
//   norefund  AgroKimya's two incoming receipts removed (the «Geri aldığımız» line drops);
//   opening   + an «İlkin qalıq» (userOpenBal, dir out) 500 ₼ for AgroKimya (the «Açılış qalığı» line);
//   cancelled + a cancelled outgoing receipt 1 000 ₼ for AgroKimya (finPaysAll keeps it, P:8208 vs P:8207);
//   newrec    + an unpaid expense MS-990 1 000 ₼ dated after every payment (its coverage);
//   credit    + a credit material purchase MA-990 400 ₼ for AgroKimya (record row, click → record detail);
//   landowner + an unpaid expense 200 ₼ and an outgoing payment 500 ₼ for the landowner «dsfersefewdfw»;
//   worker    + an outgoing payment 2 000 ₼ to Elnur Məmmədov (İşçi / briqada, 2 × 800 ₼ owed);
//   all       «Bütün bağlar», AgroKimya as exported.
// Every variant reads the party detail card, clicks the first item (layers + the record detail title), reopens the
// detail and tries Escape and an outside click.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-f3/proto.mjs <variant> [width] [email]
import { chromium, openFin, LOGINS } from '../../fin-a/lib.mjs';
import { card, layers, show } from '../gate-f1/lib.mjs';

const variant = process.argv[2] ?? 'base';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4] ?? LOGINS.sahib;
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const PARTY = { landowner: 'dsfersefewdfw', worker: 'Elnur Məmmədov' }[variant] ?? 'AgroKimya MMC';

const mutate = (u) => {
  const ak = 'AgroKimya MMC';
  const payBase = u.userPays.find((p) => p.docNo === 'ÖD-001');
  const finBase = u.userFin.find((r) => r.docNo === 'MS-077');
  if (variant === 'norefund') u.userPays = u.userPays.filter((p) => !(p.party === ak && p.dir === 'in'));
  if (variant === 'opening') (u.userOpenBal ??= []).push({ id: 'obgate1', farm: 'f1', party: ak, dir: 'out', amount: 500, date: '2026-06-01', note: '' });
  if (variant === 'cancelled') u.userPays.push({ ...payBase, id: 'pygate1', docNo: 'ÖD-990', amount: 1000, date: '2026-09-30', cancelled: { reason: 'gate', who: 'x', when: 'x' } });
  if (variant === 'newrec') u.userFin.push({ ...finBase, id: 'fgate1', docNo: 'MS-990', amount: 1000, date: '2026-11-02', cat: 'Əməliyyat' });
  if (variant === 'credit') {
    const m = u.userMaterials.find((x) => x.buy);
    u.userMaterials.push({ ...m, id: 'pmgate1', name: 'Gate gübrə', buy: { ...m.buy, docNo: 'MA-990', pay: 'Nisyə', party: ak, amount: 400, date: '2026-10-10', dueDate: '2026-11-20', farm: 'f1' } });
  }
  if (variant === 'landowner') {
    u.userFin.push({ ...finBase, id: 'fgate2', docNo: 'MS-991', amount: 200, date: '2026-10-01', cat: 'Torpaq icarəsi', party: PARTY });
    u.userPays.push({ ...payBase, id: 'pygate2', docNo: 'ÖD-991', amount: 500, date: '2026-10-02', party: PARTY });
  }
  if (variant === 'worker') u.userPays.push({ ...payBase, id: 'pygate3', docNo: 'ÖD-992', amount: 2000, date: '2026-10-28', party: PARTY });
};

const detail = (c) =>
  c && {
    card: c.card,
    overlay: c.overlayBg,
    title: c.title,
    sub: c.sub,
    tile: c.tile,
    icon: c.icon,
    amount: c.amount,
    lines: c.lines.map((l) => `${l.k}=${l.v}`),
    lineCss: c.lines[0] && { row: c.lines[0].row, k: c.lines[0].kcss, v: c.lines[0].vcss },
    itemsHdr: c.itemsHdr,
    items: c.items.map((i) => i.text),
    itemCss: c.items[0] ?? null,
    info: c.info,
    infoBox: c.infoBox,
    buttons: c.buttons,
  };

try {
  const p = await openFin(browser, width, { tab: 'Kassa', farm: variant === 'all' ? 'Bütün bağlar' : 'Quba Bağı', mutate, email });
  await p.locator('main').getByText('Alacaq — kənar', { exact: true }).first().click();
  await wait(p);
  const row = () => p.locator('main .agri-row[title^="Sətrə klik — tərəfin"]', { hasText: PARTY }).first();
  show('R0 rows', await p.locator('main .agri-row[title^="Sətrə klik — tərəfin"]').allInnerTexts().then((a) => a.map((t) => t.replace(/\s+/g, ' '))));
  if (!(await row().count())) throw new Error(`no Alacaq row for ${PARTY}`);
  await row().click();
  await wait(p);
  show('R1 detail', detail(await card(p)));
  const item = p.locator('.agri-row[title="Sətrə klik — satışın tam detalı"]');
  if (await item.count()) {
    await item.first().click();
    await wait(p);
    show('R2 layers after item click', await layers(p));
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click().catch(() => {});
    await wait(p, 300);
    show('R2 layers after Bağla', await layers(p));
    if ((await layers(p)).length) { await p.keyboard.press('Escape'); await wait(p, 300); }
  }
  await row().click();
  await wait(p);
  await p.keyboard.press('Escape');
  await wait(p, 300);
  show('R3 layers after Escape', await layers(p));
  await p.mouse.click(5, 5);
  await wait(p, 300);
  show('R4 layers after outside click', await layers(p));
} finally {
  await browser.close();
}
