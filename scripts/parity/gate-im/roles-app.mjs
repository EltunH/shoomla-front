// Gate IM round 1: who sees «İmport» / «İxrac» on Materiallar (Anbar, Tara) and Sahə işləri (Jurnal, Davamiyyət
// tabeli), per role, with the empty modal box. Usage: node scripts/parity/gate-im/roles-app.mjs [width]
import { appModal, chromium, farmSwitch, flush, openApp, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const USERS = ['sahib', 'menecer', 'muhasib', 'baxis', 'operator', 'aqronom', 'teskilat', 'sezon'];
const browser = await chromium.launch();
const head = (p) => p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(İmport|İxrac|Alış|Yeni tara qəbzi|Yeni iş qeydi)$/.test(b.innerText.trim())).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }));
try {
  for (const u of USERS) {
    const p = await openApp(browser, '/materials', width, 900, `${u}@shoomla.az`);
    await p.waitForTimeout(1200);
    const at = async (tag) => {
      const h1 = await p.evaluate(() => document.querySelector('main h1')?.innerText ?? null);
      show(`${u} ${tag}`, { url: p.url().replace('http://localhost:5173', ''), h1, buttons: await head(p) });
    };
    const both = async (label) => {
      await at(`${label}`);
      const imp = p.getByRole('button', { name: 'İmport', exact: true });
      if (u === 'sahib' && (await imp.count())) {
        await imp.click();
        await p.waitForTimeout(500);
        const m = await appModal(p);
        show(`${u} ${label} modal`, { card: m?.card, title: m?.title, focus: m?.focus });
        await p.keyboard.press('Escape');
        await p.waitForTimeout(300);
      }
    };
    await both('materials/Anbar');
    const tara = p.getByRole('button', { name: 'Tara', exact: true });
    if (await tara.count()) { await tara.click(); await p.waitForTimeout(700); await both('materials/Tara'); }
    await p.goto('http://localhost:5173/field-work');
    await p.waitForTimeout(1200);
    await both('field-work/Jurnal');
    const tabel = p.locator('main').getByText('Davamiyyət tabeli', { exact: true }).first();
    if (await tabel.count()) { await tabel.click(); await p.waitForTimeout(800); await both('field-work/Tabel'); }
    const sw = p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Sezon Bağı|Böyük Bağ/ });
    if (await sw.count()) {
      const ok = await farmSwitch(p, 'Bütün bağlar').then(() => true, () => false);
      if (ok) {
        await at('field-work all farms');
        await p.goto('http://localhost:5173/materials');
        await p.waitForTimeout(1200);
        await at('materials all farms');
      } else show(`${u} all farms`, 'no «Bütün bağlar» in the switcher');
    }
    await p.context().close();
  }
} catch (error) {
  show('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  flush(`roles-app-${width}.txt`);
}
