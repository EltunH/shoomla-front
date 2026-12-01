// Gate BG5 round 1, checker D (OA7 S7-3 .. S7-8): the «Qayıtmır» line with the sale preview patched per count (each
// count new, so no cached answer): no `residualValueQepik`, 1234, 0, `hasPrice: false`, 500 (dumped at 1.5 s and 8 s).
// Usage: node scripts/parity/gates/bg5/D/D3b-residual-app.mjs [width] > <scratchpad>/D3b-<width>.txt
import { flush, open, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { STUB_INIT, err, setStubs } from './stub.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  const { page, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width, init: STUB_INIT });
  const drawer = () => page.getByRole('dialog', { name: 'Yeni gəlir' });
  const qty = () => drawer().getByRole('spinbutton', { name: 'Say' }).first();
  const lines = () =>
    drawer().evaluate((d) => {
      const sw = d.querySelector('[role=switch]');
      if (!sw) return 'no switch';
      return [...sw.parentElement.querySelectorAll('p')].map((p) => p.textContent.replace(/[  ]/g, ' ').trim()).filter((x) => !x.startsWith('«Qayıdır»'));
    });
  const PREVIEW = '/v1/finance/sales/preview$';
  await page.getByRole('button', { name: 'Yeni gəlir' }).first().click();
  await drawer().waitFor();
  await wait(page, 900);
  await drawer().getByRole('switch').click();
  await wait(page, 700);
  await drawer().getByRole('button', { name: 'Qayıtmır' }).first().click();
  for (const [tag, count, stub] of [
    ['S7-3 no residualValueQepik', '7', { patch: 'json.data?.tara?.lines?.forEach((l) => delete l.residualValueQepik); return json;' }],
    ['S7-5 sent 1234', '8', { patch: 'json.data?.tara?.lines?.forEach((l) => { l.residualValueQepik = 1234; }); return json;' }],
    ['S7-6 sent 0', '9', { patch: 'json.data?.tara?.lines?.forEach((l) => { l.residualValueQepik = 0; }); return json;' }],
    ['S7-8 hasPrice false', '10', { patch: 'json.data?.tara?.lines?.forEach((l) => { l.hasPrice = false; l.residualValueQepik = null; }); return json;' }],
    ['S7-4 500', '11', err(500, { code: 'INTERNAL' })],
  ]) {
    await setStubs(page, [{ method: 'POST', re: PREVIEW, ...stub }]);
    await qty().fill(count);
    await wait(page, 1500);
    show(`${tag} (count ${count}) 1.5 s`, await lines());
    if (tag.includes('500')) {
      show('500 drawer text at 1.5 s', (await drawer().innerText()).replace(/\s+/g, ' ').slice(0, 400));
      await wait(page, 7000);
      show('500 at 8.5 s', await lines());
      show('500 save button', await drawer().getByRole('button', { name: 'Gəliri qeyd et' }).isDisabled());
    }
  }
  await setStubs(page, []);
  await qty().fill('3');
  await wait(page, 1500);
  show('stub off, count 3', await lines());
  flush('end', log);
} finally {
  await browser.close();
}
