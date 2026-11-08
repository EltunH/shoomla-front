// Gate finance-crew-pay-names, prototype side (owner data, in-memory changes for this run only).
// Opens Maliyyə › Kassa on a farm, «Verəcək — kənar», the crew row's «Ödə», and reads the breakdown rows
// (P:3271-3279): doc, date, desc text, title, width, overflow (CSS ellipsis), remaining. Then the Məsrəf / Sərmayə list
// rows of the given docs and the «Bu gün» row of the crew.
// Variants:
//   heme      Quba Bağı, «Həmyəlidən gələnlər 4 nəfər» as exported (MS-041 …);
//   piece     same, MS-079 (crew-mode piece note, 108 chars) set unpaid;
//   each      QA-SEZON, «QA-S Budamaçılar 5 nəfər» (MS-082, per-worker piece note, 129 chars);
//   capex     Quba Bağı, «Qonaqkənddən 4 nəfər» (SR-001, Sərmayə set-up wage; void in the export, opened again);
//   long      Quba Bağı, MS-026 with the block «Qoz-fındıq bağı · 11-ci kvartal» (a day-wage note over 64 chars).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-crewpay/proto.mjs <variant> [width]
import { chromium, openFin } from '../../fin-a/lib.mjs';

const variant = process.argv[2] ?? 'heme';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const CFG = {
  heme: { farm: 'Quba Bağı', party: 'Həmyəlidən gələnlər 4 nəfər', docs: ['MS-041', 'MS-026'] },
  piece: { farm: 'Quba Bağı', party: 'Həmyəlidən gələnlər 4 nəfər', docs: ['MS-079'] },
  each: { farm: 'QA-SEZON', party: 'QA-S Budamaçılar 5 nəfər', docs: ['MS-082'] },
  capex: { farm: 'Quba Bağı', party: 'Qonaqkənddən 4 nəfər', docs: ['SR-001'] },
  long: { farm: 'Quba Bağı', party: 'Həmyəlidən gələnlər 4 nəfər', docs: ['MS-026'] },
}[variant];
const mutate = (u) => {
  const r = (no) => u.userFin.find((x) => x.docNo === no);
  if (variant === 'piece') r('MS-079').paid = false;
  // SR-001 is void in the export: open it again and drop that party's payments, so the Sərmayə wage is owed.
  if (variant === 'capex') {
    delete r('SR-001').status;
    u.userPays = u.userPays.filter((x) => x.party !== 'Qonaqkənddən 4 nəfər');
  }
  if (variant === 'long') r('MS-026').note = 'Avto — Sİ-026 Parsinka basdırma (Qoz-fındıq bağı · 11-ci kvartal)';
};

const breakdown = (p) =>
  p.evaluate(() => {
    const box = [...document.querySelectorAll('div')].find((d) => d.style.maxHeight === '180px' && d.offsetParent);
    if (!box) return null;
    return [...box.children]
      .filter((r) => r.style.display === 'flex')
      .map((row) => {
        const s = [...row.children];
        const desc = s[2];
        const c = getComputedStyle(desc);
        return {
          doc: s[0].innerText,
          date: s[1].innerText,
          desc: desc.innerText,
          title: desc.title,
          descLen: desc.innerText.length,
          w: Math.round(desc.getBoundingClientRect().width),
          cut: desc.scrollWidth > desc.clientWidth,
          css: `${c.fontSize} ${c.color} ${c.textOverflow} ${c.whiteSpace}`,
          rest: s.slice(3).map((x) => x.innerText).join(' | '),
        };
      });
  });

const browser = await chromium.launch();
try {
  const p = await openFin(browser, width, { tab: 'Kassa', farm: CFG.farm, mutate });
  await p.locator('main').getByText('Verəcək — kənar', { exact: true }).first().click();
  await p.waitForTimeout(500);
  const row = p.locator('main div, main tr').filter({ hasText: CFG.party }).filter({ has: p.getByRole('button', { name: 'Ödə', exact: true }) }).last();
  if (!(await row.count())) {
    show('V rows', (await p.locator('main').innerText()).split('\n').filter((x) => /nəfər|briqada/.test(x)).slice(0, 30));
    throw new Error(`no Verəcək row for ${CFG.party}`);
  }
  await row.getByRole('button', { name: 'Ödə', exact: true }).first().click();
  await p.waitForTimeout(700);
  const rows = await breakdown(p);
  show('B1 breakdown', rows?.filter((r) => CFG.docs.includes(r.doc) || variant === 'heme'));
  show('B1 count', rows?.length);
  await p.getByRole('button', { name: 'İmtina', exact: true }).last().click();
  await p.waitForTimeout(300);

  // «Bu gün»
  await p.locator('main').getByText('Bu gün', { exact: true }).first().click().catch(() => {});
  await p.waitForTimeout(500);
  const t = (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
  const i = t.findIndex((x) => x === CFG.party);
  show('T «Bu gün» around the crew', i >= 0 ? t.slice(Math.max(0, i - 1), i + 6) : 'not listed');

  for (const tab of ['Məsrəf', 'Sərmayə']) {
    const { finTab } = await import('../../fin-a/lib.mjs');
    await finTab(p, tab);
    const lines = await p.locator('main tr.agri-row').evaluateAll((rs) => rs.map((r) => r.innerText.replace(/\s+/g, ' ').trim()));
    for (const doc of CFG.docs) show(`M ${tab} row ${doc}`, lines.filter((x) => x.includes(doc)).map((x) => x.slice(0, 260)));
  }
} finally {
  await browser.close();
}
