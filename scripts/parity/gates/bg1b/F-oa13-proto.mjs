// Gate BG1b round 1, checker F: OA13 (party import preview row rules) on the prototype with the owner data, Sahib on
// Quba Bağı: Müştərilər and Təchizatçılar › İmport with pasted rows (names 1 / 2 / 90 / 91 / 121, empty name with a
// note, phones, another type's name, own-type name, an in-file repeat, an invalid «Növ»); counts, rows, «Yaz» state.
// Writes nothing (the modal is closed). Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg1b/F-oa13-proto.mjs [width]
import { openFin, finFarm, show } from '../../fin-a/lib.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const brief = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && /rgba\(15, 23, 42, 0\.42\)/.test(getComputedStyle(d).backgroundColor)).at(-1);
  if (!ov) return null;
  const card = ov.firstElementChild;
  const prevHead = [...card.querySelectorAll('span')].find((e) => e.innerText === 'ÖNİZLƏMƏ');
  const list = prevHead?.parentElement?.nextElementSibling;
  const save = [...card.querySelectorAll('button')].find((b) => /^Yaz — /.test(b.innerText.trim()));
  return {
    counts: prevHead?.nextElementSibling?.innerText ?? null,
    rows: list ? [...list.children].map((row) => [...row.children].map((c) => c.innerText).join(' ').slice(0, 160)) : [],
    save: save ? `${save.innerText.trim()} | ${getComputedStyle(save).backgroundColor} | ${getComputedStyle(save).cursor}` : null,
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  };
});

const browser = await launchLocked();
try {
  const p = await openFin(browser, width, { noNav: true });
  await finFarm(p, 'Quba Bağı').catch(() => show('farm', 'could not pick Quba Bağı'));
  const tab = async (label) => {
    if (phone) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
    if (!(await p.locator('aside div', { hasText: new RegExp(`^${label}$`) }).last().isVisible().catch(() => false))) { await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await p.waitForTimeout(700); }
    if (phone && label !== 'Müştərilər') {
      const sel = p.locator('main select').first();
      const v = await sel.evaluate((s, l) => [...s.options].find((o) => o.text === l)?.value, label).catch(() => null);
      if (v) { await sel.selectOption(v); await p.waitForTimeout(600); return; }
    }
    await p.locator('aside div', { hasText: new RegExp(`^${label}$`) }).last().dispatchEvent('click');
    await p.waitForTimeout(700);
    if (phone) { await p.mouse.click(380, 600).catch(() => {}); await p.waitForTimeout(400); }
  };
  const run = async (tag, label, lines) => {
    await tab(label);
    show(`${tag} head`, (await p.locator('main').innerText()).split('\n').slice(0, 3));
    await p.locator('main button', { hasText: /^İmport$/ }).first().click();
    await p.waitForTimeout(500);
    await p.locator('textarea').last().fill(lines.join('\n'));
    await p.waitForTimeout(500);
    const b = await brief(p);
    show(`${tag} counts / save / overflow`, { counts: b?.counts, save: b?.save, overflow: b?.overflow });
    for (const row of b?.rows ?? []) console.log(`  ${row}`);
    await p.locator('button', { hasText: /^Bağla$/ }).last().click();
    await p.waitForTimeout(300);
  };
  await run('U customers', 'Müştərilər', ['Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd', 'C;;', 'Ab;;', `${'N'.repeat(121)};;`, `${'M'.repeat(90)};;`, `${'L'.repeat(91)};;`, ';;;;;bir qeyd', 'Tel Az;;050 1', 'Tel Herf;;abc 1234567', 'Tel Uzun;;+994 50 123 45 67 89 00 11', 'Tel Yaxşı;;+994 (12) 555-10-21', 'AgroKimya MMC;;', 'dsfersefewdfw;;', 'BAKI MARKETLƏRİ ASC;;', 'F13 Yeni Alıcı;;', 'F13 Yeni Alıcı;;', 'Növ Səhv;Şirkət;']);
  await run('S suppliers', 'Təchizatçılar', ['Ad;Növ', 'Bakı Marketləri ASC;', 'Yara Azerbaijan;Gübrə', 'F13 Satıcı;Ting', 'F13 Satıcı;']);
  await run('L landowners', 'Torpaq sahibləri', ['Ad;Telefon', 'Araz Market ASC;', 'F13 Sahib;050 1']).catch((e) => show('L landowners FAILED', String(e).split('\n')[0]));
} catch (e) {
  show('ERR', String(e).split('\n')[0]);
} finally {
  await browser.close();
}
