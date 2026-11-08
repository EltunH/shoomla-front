// Gate FW-01b (round 1): every role on «Bütün bağlar» → «Davamiyyət tabeli», both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw01b/roles.mjs [width] [proto|app]
import { chromium, openApp, openProto, show } from '../../a3-sz/gate-s1/lib.mjs';
import { protoFarm, protoNav } from '../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const side = process.argv[3] ?? 'app';
const pause = (p, ms = 400) => p.waitForTimeout(ms);
const browser = await chromium.launch();
try {
  if (side === 'proto') {
    for (const email of ['qa-operator@qa.az', 'qa-aqronom@qa.az', 'qa-baxis@qa.az', 'qa-muhasib@qa.az']) {
      const p = await openProto(browser, width, { email, noNav: true });
      p.on('dialog', (d) => d.dismiss());
      const hasNav = await p.locator('.agri-nav', { hasText: 'Sahə işləri' }).count();
      if (!hasNav) { show(`R ${email}`, 'no «Sahə işləri» nav'); await p.context().close(); continue; }
      await protoNav(p, width, 'Sahə işləri');
      const farms = await p.evaluate(() => [...document.querySelectorAll('button')].map((b) => b.innerText.trim()).filter((t) => /Bağı|Bütün bağlar|QA-/.test(t) && t.length < 40).slice(0, 3));
      await protoFarm(p, 'Bütün bağlar').catch(() => {});
      await p.locator('button', { hasText: /^Davamiyyət tabeli$/ }).click();
      await pause(p, 600);
      const lines = await p.evaluate(() => (document.querySelector('.agri-view') ?? document.body).innerText.split('\n').map((t) => t.trim()).filter(Boolean));
      const at = lines.indexOf('Günlük davamiyyət — «bu gün gələnlər»');
      const opts = await (async () => {
        const b = p.locator('button', { hasText: /^Davamiyyət yaz$/ });
        if (!(await b.count())) return 'no button';
        await b.click(); await pause(p, 500);
        const o = await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card select')].slice(0, 1).map((s) => [...s.options].map((x) => x.text)));
        return o;
      })();
      show(`R ${email}`, { headerFarmButtons: farms, today: lines.slice(at, at + 4), sheet: lines.some((t) => t.startsWith('Daimi işçilər — adbaad')), dialogFarmOptions: opts });
      await p.context().close();
    }
  } else {
    for (const email of [...(process.argv[4] ? process.argv[4].split(',') : ['menecer@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az', 'operator@shoomla.az', 'yeni@shoomla.az'])]) {
      const p = await openApp(browser, width, email, '/field-work');
      const nav = await p.getByRole('link', { name: 'Sahə işləri' }).count();
      const picker = p.locator('button[aria-label^="Bağ seçimi:"]');
      let all = 'no picker';
      if (await picker.count()) {
        await picker.click(); await pause(p, 300);
        const item = p.getByRole('menuitemradio', { name: /^Bütün bağlar/ });
        all = (await item.count()) ? 'offered' : 'not offered';
        if (await item.count()) { await item.click(); await pause(p, 1000); } else await p.keyboard.press('Escape');
      }
      const tab = p.getByRole('button', { name: 'Davamiyyət tabeli' });
      if (!(await tab.count()) || (await tab.isDisabled())) { show(`R ${email}`, { nav, all, tab: (await tab.count()) ? 'disabled' : 'none', main: (await p.locator('main').innerText()).slice(0, 200) }); await p.context().close(); continue; }
      await tab.click(); await pause(p, 1500);
      const lines = await p.locator('main').evaluate((e) => e.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
      const at = lines.findIndex((t) => /^Günlük davamiyyət/.test(t));
      const w = p.getByRole('button', { name: 'Davamiyyət yaz' });
      let opts = 'no button';
      if (await w.count()) { await w.click(); await pause(p, 600); opts = await p.getByRole('dialog').locator('select').first().evaluate((s) => [s.getAttribute('aria-label'), ...[...s.options].map((o) => o.text)]).catch(() => 'no select'); }
      show(`R ${email}`, { nav, all, today: at >= 0 ? lines.slice(at, at + 4) : null, sheet: lines.some((t) => t.startsWith('Daimi işçilər — adbaad')), tabText: at < 0 ? lines.slice(lines.findIndex((t) => t === 'Davamiyyət tabeli'), lines.findIndex((t) => t === 'Davamiyyət tabeli') + 6) : undefined, dialogFirstSelect: opts });
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
