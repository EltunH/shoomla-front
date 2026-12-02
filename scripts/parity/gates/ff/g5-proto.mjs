// Gate FF round 1, FF-g-5: the prototype's Ziyan row of a closed lot's remainder (owner data has one, `zyLT…`): does it
// carry the × («Qeydi sil (surəti auditdə qalır)», P:2045-2046, `canDel:(!r.isTree)` P:13760) and what its detail says.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/ff/g5-proto.mjs [width]
import { chromium, protoNav } from '../../a3-pl/gate/h.mjs';
import { openProto } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openProto(browser, width);
  // The owner data holds no live remainder row (its LT-008 one was removed by a reopen, R-42): add the object the
  // prototype's own «Yekunlaşdır» writes (P:12448), on the farm and date of the first owner row, then reload.
  await p.evaluate(() => {
    const key = 'agriUserData.v1';
    const u = JSON.parse(localStorage.getItem(key));
    const first = u.userZiyan[0];
    u.userZiyan = [
      { id: 'zyLTgate', lotId: 'LT-901', auto: 1, date: first.date, farm: first.farm, kvId: null, cat: 'Məhsul',
        desc: 'Lot qalığı — LT-901 Alma (Golden 300 kq)', qty: 300, unit: 'kq', value: null,
        reason: 'Lot yekunlaşdı — satılmamış qalıq', who: 'Gate', when: first.when ?? null },
      ...u.userZiyan,
    ];
    localStorage.setItem(key, JSON.stringify(u));
  });
  await p.reload();
  await p.waitForTimeout(1200);
  const login = p.getByRole('button', { name: 'Daxil ol' });
  if (await login.count()) {
    await login.click();
    await p.waitForTimeout(1500);
  }
  await protoNav(p, width, 'Maliyyə');
  await p.locator('div', { hasText: /^Daha çox ▾$/ }).last().click();
  await p.waitForTimeout(300);
  await p.locator('div', { hasText: /^Ziyan$/ }).last().click();
  await p.waitForTimeout(900);
  const rows = await p.evaluate(() => {
    const del = [...document.querySelectorAll('button[title="Qeydi sil (surəti auditdə qalır)"]')].filter(
      (b) => b.offsetParent !== null,
    );
    // The × whose own row (the nearest ancestor holding one ×) names LT-901.
    const inRow = del.flatMap((b) => {
      let e = b.parentElement;
      while (e && e.querySelectorAll('button[title="Qeydi sil (surəti auditdə qalır)"]').length === 1) {
        if (e.innerText.includes('LT-901')) return [e.innerText.replace(/\s+/g, ' ').trim().slice(0, 160)];
        e = e.parentElement;
      }
      return [];
    });
    return {
      lotShown: document.body.innerText.includes('Lot qalığı — LT-901'),
      xInLotRow: inRow,
      xOnPage: del.length,
    };
  });
  show('G5 proto lot row', rows);
  await p.getByText(/Lot qalığı — LT-901/).first().click();
  await p.waitForTimeout(600);
  const det = await p.evaluate(() => {
    const t = document.body.innerText;
    const i = t.indexOf('Mənbə');
    return i < 0 ? null : t.slice(i, i + 60).replace(/\s+/g, ' ');
  });
  show('G5 proto detail Mənbə', det);
  await p.context().close();
} finally {
  await browser.close();
}
