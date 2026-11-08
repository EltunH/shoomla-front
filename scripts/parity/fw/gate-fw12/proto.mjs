// Gate FW-12 round 1, prototype side: the plan drawer's attendance gate (N2) and the day-over box, with the owner's
// data plus a seeded record today on Quba Bağı (3 «Həmyəlidən gələnlər», staff «Bəxtiyar Vahabzadə») and a pending
// entry today with 2 of that category. Map: wiki/prototype/Field Work Drawer Logic.md §6, §8 gate 8.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/gate-fw12/proto.mjs [width] [sahib|operator] [lock]
import { openProto } from '../../a3-sz/gate-s1/lib.mjs';
import { chromium, protoNav } from '../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const role = process.argv[3] ?? 'sahib';
const withLock = process.argv[4] === 'lock';
const EMAIL = { sahib: 'sahib@agroshefa.az', operator: 'resad@agroshefa.az' }[role];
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
    email: EMAIL,
    noNav: true,
    mutate: (u) => {
      u.userAttendance.push({
        id: 'att-gate',
        date: TODAY,
        farm: 'f1',
        staff: ['Bəxtiyar Vahabzadə'],
        gm: [{ cat: 'Həmyəlidən gələnlər', gender: 'Kişi', count: 3 }],
        note: '',
        who: 'Elçin Şəfa',
        when: dmy(TODAY) + ' 07:00',
      });
      u.fwList.unshift({
        id: 'gx-0', docNo: 'Sİ-990', groupId: 'gx', groupN: 1, date: dmy(TODAY), farm: 'f1',
        block: 'Alma bağı · 1-ci kvartal', type: 'Budama', crew: 'Həmyəlidən gələnlər 2 nəfər', pay: [[2, 25]],
        workers: [{ who: 'Həmyəlidən gələnlər', count: 2, rate: 25, monthly: false, gender: 'Kişi' }],
        plan: '—', actual: '', status: 'gözləyir', diff: '—',
      });
      if (withLock) u.cfgLockByFarm = { ...(u.cfgLockByFarm || {}), f1: TODAY };
    },
  });
  await protoNav(p, width, 'Sahə işləri');
  const body = () => p.evaluate(() => document.body.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
  const toastOf = async (fn) => {
    await p.waitForTimeout(6300);
    const before = new Set(await body());
    await fn();
    await p.waitForTimeout(450);
    return (await body()).filter((t) => !before.has(t) && /davamiyy|adam-gün|Dövr|yaradıldı|İş növü|İşçi sətrini/.test(t));
  };
  const toastKind = () =>
    p.evaluate(() =>
      [...document.querySelectorAll('[role="alert"], [role="status"]')]
        .filter((d) => /adam-gün olur|davamiyyətində|davamiyyət yazılmayıb|Dövr bağlıdır|yaradıldı/.test(d.innerText))
        .map((d) => `${d.getAttribute('role')} ${getComputedStyle(d).borderLeftColor}`),
    );
  const box = () =>
    p.evaluate(() => {
      const title = [...document.querySelectorAll('div')].find((e) => e.children.length === 0 && e.innerText.startsWith('Günün adam-günü'));
      if (!title) return null;
      const b = title.parentElement;
      const s = getComputedStyle(b);
      const ts = getComputedStyle(title);
      const tx = b.children[1];
      const ta = b.querySelector('textarea');
      const as = getComputedStyle(ta);
      const r = b.getBoundingClientRect();
      return {
        rect: `${Math.round(r.width)}x${Math.round(r.height)}`,
        box: `${s.backgroundColor} ${s.borderTopColor} ${s.borderTopWidth} r${s.borderRadius} ${s.padding} gap ${s.rowGap}`,
        title: `${title.innerText} ${ts.fontSize}/${ts.fontWeight} ${ts.color}`,
        text: `${tx.innerText} ${getComputedStyle(tx).fontSize} ${getComputedStyle(tx).lineHeight} ${getComputedStyle(tx).color}`,
        textarea: `${ta.placeholder} rows ${ta.rows} ${as.borderTopColor} r${as.borderRadius} ${as.padding} ${as.fontSize} h${Math.round(ta.getBoundingClientRect().height)} w${Math.round(ta.getBoundingClientRect().width)} resize ${as.resize} bg ${as.backgroundColor} color ${as.color} value «${ta.value}»`,
        prev: b.previousElementSibling?.innerText.slice(0, 40),
        next: b.nextElementSibling?.innerText.slice(0, 40),
      };
    });
  const count = (i) => p.locator('.agri-drawer-body input[type="number"]').nth(i);
  const save = () => p.locator('.agri-drawer-body + div button').last().click();
  const date = () => p.locator('.agri-drawer-body input[type="date"]').first();
  const reason = () => p.getByPlaceholder('səbəb (ən azı 5 hərf)');

  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
  await p.waitForTimeout(700);
  show('P1 open (4 heads, came 3, used 2): box', await box());
  await p.getByPlaceholder('iş növü axtar…').first().click();
  await p.waitForTimeout(300);
  await p.locator('[data-selbox] div[style*="absolute"] div', { hasText: /^Budama$/ }).first().click();
  await p.waitForTimeout(300);
  show('P2 save 4 > 3', await toastOf(save));
  show('P2 toast colour', await toastKind());
  await count(0).fill('2');
  await p.waitForTimeout(400);
  show('P3 2 heads: box', await box());
  show('P4 save, no reason', await toastOf(save));
  show('P4 toast colour', await toastKind());
    await reason().fill('abcd ');
  await p.waitForTimeout(300);
  show('P5 save, «abcd »', await toastOf(save));
    // Day-over without a reason AND an absent monthly name: which toast first?
  await reason().fill('');
  await p.getByRole('button', { name: /İşçi sətri əlavə et/ }).click();
  await p.waitForTimeout(300);
  await p.getByRole('button', { name: /^Aylıq maaşlı$/ }).nth(1).click();
  await p.waitForTimeout(300);
  await p.getByRole('button', { name: /işçiləri adbaad seç/ }).first().click().catch((e) => show('names btn', String(e).slice(0, 80)));
  await p.waitForTimeout(300);
  await p.getByText('Elnur Məmmədov', { exact: false }).last().click().catch((e) => show('pick name', String(e).slice(0, 80)));
  await p.waitForTimeout(300);
  await p.getByRole('button', { name: /^Bağla$/ }).first().click().catch(() => {});
  await p.waitForTimeout(300);
  show('P6 monthly line + box', { box: (await box())?.text });
  show('P6 save: day-over w/o reason + absent monthly', await toastOf(save));
    await reason().fill('günorta keçdi');
  await p.waitForTimeout(300);
  show('P7 save: reason ok + absent monthly', await toastOf(save));
  show('P7 toast colour', await toastKind());
    // Remove the monthly line (second X of the worker lines).
  const xs = p.locator('.agri-drawer-body button:has(svg.lucide-x), .agri-drawer-body button:has(i[data-lucide="x"])');
  show('X buttons', await xs.count());
  await xs.nth(1).click().catch((e) => show('remove', String(e).slice(0, 80)));
  await p.waitForTimeout(300);
  show('P8 lines after remove', await p.locator('.agri-drawer-body input[type="number"]').evaluateAll((els) => els.map((e) => e.value)));
  // Female + male of one category: 1 Kişi + 1 Qadın.
  await count(0).fill('1');
  await p.getByRole('button', { name: /İşçi sətri əlavə et/ }).click();
  await p.waitForTimeout(300);
  await p.getByRole('button', { name: /^Qadın$/ }).nth(1).click();
  await p.waitForTimeout(400);
  show('P9 1 Kişi + 1 Qadın: box', (await box())?.text);
  await count(0).fill('2');
  await count(1).fill('2');
  await p.waitForTimeout(400);
  show('P10 2 + 2 same category: box', (await box())?.text ?? null);
  show('P10 save', await toastOf(save));
    await count(1).fill('1');
  await count(0).fill('0');
  await p.waitForTimeout(400);
  show('P11 0 + 1: box', (await box())?.text ?? null);
  await count(0).fill('');
  await p.waitForTimeout(400);
  show('P11b empty + 1: box', (await box())?.text ?? null);
  await count(0).fill('1');
  await p.waitForTimeout(400);
  show('P12 1 + 1 back: box', (await box())?.text ?? null);
  for (const d of [1, 3]) {
    await date().fill(iso(d));
    await p.waitForTimeout(400);
    show(`P13 date ${iso(d)}: box`, (await box())?.text ?? null);
    show(`P13 save ${iso(d)}`, await toastOf(save));
    show('P13 toast colour', await toastKind());
  }
  const mode = process.argv[4] ?? '';
  if (mode === 'future' || mode === 'old') {
    await date().fill(iso(mode === 'future' ? -1 : 4));
    await count(0).fill('99');
    await p.waitForTimeout(400);
    show(`P15 ${mode} date, 99 heads: box`, (await box())?.text ?? null);
    show(`P15 save ${mode}`, await toastOf(save));
    show('P15 toast colour', await toastKind());
  } else {
    await date().fill(TODAY);
    await p.waitForTimeout(400);
    show('P14 today again: box', (await box())?.text ?? null);
    await reason().fill('  ab cd  ');
    if (mode === 'noover') {
      await count(0).fill('0');
      await p.waitForTimeout(400);
      show('P14 noover: box', (await box())?.text ?? null);
    }
    show(`P14 save «  ab cd  » ${mode}`, await toastOf(save));
    show('P14 stored', await p.evaluate(() => {
      const u = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
      return (u.fwList || []).slice(0, 2).map((e) => `${e.docNo} ${e.date} ${JSON.stringify(e.workers)} reason=${e.dayOverReason ?? '(none)'}`);
    }));
  }
} finally {
  await browser.close();
}
