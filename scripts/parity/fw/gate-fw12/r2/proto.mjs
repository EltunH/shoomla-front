// Gate FW-12 round 2, prototype side (owner data + the round 1 seed: record today on Quba Bağı with 3 «Həmyəlidən
// gələnlər», pending Sİ-990 today with 2 of them).
//   dialog  plan 4 refused (4 > 3) → «Ləğv et» → «Davamiyyət yaz» today 3 → 5, Saxla → reopen: box at open and with
//           the task; 3 heads; 4 again
//   quick   box at 2, reason typed, 2 → 3 and save at once; stored reason
//   resave  plan 1 saved (2 + 1 = 3) → reopen, same task, 1 head: box?
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/gate-fw12/r2/proto.mjs [width] [dialog|quick|resave]
import { openProto } from '../../../a3-sz/gate-s1/lib.mjs';
import { chromium, protoNav } from '../../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const scenario = process.argv[3] ?? 'dialog';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const iso = (d) => {
  const t = new Date(Date.now() - d * 864e5);
  return new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
const dmy = (s) => s.split('-').reverse().join('.');
const TODAY = iso(0);

const browser = await chromium.launch();
try {
  const p = await openProto(browser, width, {
    email: 'sahib@agroshefa.az',
    noNav: true,
    mutate: (u) => {
      u.userAttendance.push({
        id: 'att-gate', date: TODAY, farm: 'f1', staff: ['Bəxtiyar Vahabzadə'],
        gm: [{ cat: 'Həmyəlidən gələnlər', gender: 'Kişi', count: 3 }], note: '', who: 'Elçin Şəfa', when: dmy(TODAY) + ' 07:00',
      });
      u.fwList.unshift({
        id: 'gx-0', docNo: 'Sİ-990', groupId: 'gx', groupN: 1, date: dmy(TODAY), farm: 'f1',
        block: 'Alma bağı · 1-ci kvartal', type: 'Budama', crew: 'Həmyəlidən gələnlər 2 nəfər', pay: [[2, 25]],
        workers: [{ who: 'Həmyəlidən gələnlər', count: 2, rate: 25, monthly: false, gender: 'Kişi' }],
        plan: '—', actual: '', status: 'gözləyir', diff: '—',
      });
    },
  });
  await protoNav(p, width, 'Sahə işləri');
  const body = () => p.evaluate(() => document.body.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
  const toastOf = async (fn, settle = 450) => {
    await p.waitForTimeout(6300);
    const before = new Set(await body());
    await fn();
    await p.waitForTimeout(settle);
    return (await body()).filter((t) => !before.has(t) && /davamiyy|adam-gün|Dövr|yaradıldı|yadda/i.test(t));
  };
  const boxText = () =>
    p.evaluate(() => {
      const title = [...document.querySelectorAll('div')].find((e) => e.children.length === 0 && e.innerText.startsWith('Günün adam-günü'));
      if (!title) return null;
      return title.parentElement.children[1].innerText;
    });
  const count = (i = 0) => p.locator('.agri-drawer-body input[type="number"]').nth(i);
  const save = () => p.locator('.agri-drawer-body + div button').last().click();
  const reason = () => p.getByPlaceholder('səbəb (ən azı 5 hərf)');
  const openDrawer = async () => {
    await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
    await p.waitForTimeout(700);
  };
  const pickTask = async () => {
    await p.getByPlaceholder('iş növü axtar…').first().click();
    await p.waitForTimeout(300);
    await p.locator('[data-selbox] div[style*="absolute"] div', { hasText: /^Budama$/ }).first().click();
    await p.waitForTimeout(300);
  };
  const stored = () =>
    p.evaluate((d) => {
      const u = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
      return (u.fwList || []).filter((e) => e.date === d).map((e) => `${e.docNo} ${JSON.stringify((e.workers || []).map((w) => w.count))} reason=${e.dayOverReason ?? '(none)'}`);
    }, dmy(TODAY));

  if (scenario === 'dialog') {
    await openDrawer();
    await pickTask();
    show('D1 plan 4: box', await boxText());
    show('D1 save', await toastOf(save));
    await p.getByRole('button', { name: /^Ləğv et$/ }).last().click();
    await p.waitForTimeout(500);
    await p.getByRole('button', { name: /Davamiyyət tabeli/ }).first().click();
    await p.waitForTimeout(700);
    await p.getByRole('button', { name: /Davamiyyət yaz/ }).first().click();
    await p.waitForTimeout(700);
    const c = p.getByPlaceholder('say');
    show('D2 dialog counts', await c.evaluateAll((els) => els.map((e) => e.value)));
    await c.first().fill('5');
    await c.first().dispatchEvent('change');
    await p.waitForTimeout(300);
    show('D2 attendance save', await toastOf(() => p.getByRole('button', { name: /^Saxla$/ }).last().click()));
    show('D2 record', await p.evaluate((d) => JSON.parse(localStorage.getItem('agriUserData.v1')).userAttendance.filter((a) => a.date === d && a.farm === 'f1').map((a) => JSON.stringify(a.gm)), TODAY));
    const jr = p.getByRole('button', { name: /Jurnal/ }).first();
    if (await jr.count()) await jr.click().catch(() => {});
    await p.waitForTimeout(500);
    await openDrawer();
    show('D3 reopen (4 heads, no task): box', await boxText());
    await pickTask();
    show('D3 task, 4 heads: box', await boxText());
    await count().fill('3');
    await p.waitForTimeout(400);
    show('D4 3 heads: box', await boxText());
    await count().fill('4');
    await p.waitForTimeout(400);
    show('D5 4 again: box', await boxText());
  }

  if (scenario === 'quick') {
    await openDrawer();
    await pickTask();
    await count().fill('2');
    await p.waitForTimeout(400);
    show('Q1 plan 2: box', await boxText());
    await reason().fill('günorta keçdi');
    await p.waitForTimeout(6300);
    await count().fill('3');
    const before = new Set(await body());
    await save();
    await p.waitForTimeout(450);
    show('Q2 2 → 3 and save at once', (await body()).filter((t) => !before.has(t) && /davamiyy|adam-gün|yaradıldı/.test(t)));
    show('Q2 stored', await stored());
  }

  if (scenario === 'resave') {
    await openDrawer();
    await pickTask();
    await count().fill('1');
    await p.waitForTimeout(400);
    show('R1 plan 1: box', await boxText());
    show('R1 save', await toastOf(save));
    show('R1 stored', await stored());
    await openDrawer();
    show('R2 reopen: box', await boxText());
    await pickTask();
    await count().fill('1');
    await p.waitForTimeout(400);
    show('R2 task, 1 head: box', await boxText());
  }
} finally {
  await browser.close();
}
