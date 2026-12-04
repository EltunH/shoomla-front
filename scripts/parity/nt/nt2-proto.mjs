// Group NT slice NT2 (docs/inventory/drafts/nt-gate-nits.md NT-6): the prototype «Sortlar» import with a switched-off
// product, live with the owner data. «Nar» is switched off through its own «Aktivdir» switch on «Məhsullar» (the
// `userRegOff['products|Nar']` key `regOff` P:7634 reads); writes stay in the throw-away browser context.
//   P:9512-9513 known = sortsByProduct keys + _catRows('userProducts') names (no regOff filter), else «naməlum məhsul».
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/nt/nt2-proto.mjs [width] > scripts/parity/nt/out/nt2-proto-<width>.txt
import { chromium, open, view, modal, state, tab, rowByName, show } from '../s3-rc/rc3-lib.mjs';
import { dialog } from '../s3-au/au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const rows = async (p) => {
  const v = await view(p, 12);
  return v.rows.length ? v.rows : v.cards;
};
try {
  const p = await open(browser, width, { tabId: 'products' });
  show('P products before', await rows(p));
  if (width >= 820) await rowByName(p, 'Nar').locator('button[title="Aktivdir"]').first().click();
  else
    await p
      .locator('main div[style*="border-radius: 12px"]', { hasText: /^Nar/ })
      .last()
      .getByText('Aktiv', { exact: true })
      .click();
  await p.waitForTimeout(500);
  show('P confirm after the switch', await modal(p));
  const confirm = p.locator('div[style*="position: fixed"] button', { hasText: /Deaktiv|Bəli|Təsdiq|Söndür/ });
  if (await confirm.count()) {
    await confirm.last().click();
    await p.waitForTimeout(500);
  }
  show('P products after', await rows(p));
  show('P stored userRegOff', await state(p, ['userRegOff']));
  await tab(p, 'varieties', width);
  await p.locator('main button', { hasText: /^İmport$/ }).first().click();
  await p.waitForTimeout(500);
  await p
    .locator('textarea')
    .first()
    .fill(['Sort adı;Məhsul;Yetişmə;Saxlama', 'Söndürülmüş BF;Nar;;', 'Naməlum BF;Banan;;', 'Aktiv BF;Alma;;'].join('\n'));
  await p.waitForTimeout(900);
  const text = (await dialog(p))?.text ?? [];
  show('I preview (Nar off)', text.slice(text.indexOf('ÖNİZLƏMƏ')));
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
