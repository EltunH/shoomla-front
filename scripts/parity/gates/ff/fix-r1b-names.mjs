// Gate FF round 1 leftover: which plantings panel parts and dialogs show a system sort's stored English name. The
// plantings read of Quba Bağı is patched: every planting of f1k1 written «Conference» with key CONFERENCE (BR-22).
// Usage: node scripts/parity/gates/ff/fix-r1b-names.mjs [width]
import { dialog, go, open, overflow, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP, setStubs } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const names = (text) => ({ Conference: (text.match(/Conference/g) ?? []).length, Konfrans: (text.match(/Konfrans/g) ?? []).length });
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
try {
  const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
  await setStubs(p, [
    {
      method: 'GET',
      re: '/v1/plantings\\?',
      patch: `(json.data ?? []).forEach((r) => { if (r.parcelId === 'f1k1') { r.varietyName = 'Conference'; r.varietySystemKey = 'CONFERENCE'; } }); return json;`,
    },
  ]);
  const panel = () => p.getByRole('region', { name: 'Alma · 1-ci kvartal' });
  for (const tab of ['varieties', 'rowMap', 'history']) {
    await step(`panel ${tab}`, async () => {
      await go(p, `/plantings?parcel=f1k1&tab=${tab}`);
      await panel().waitFor({ timeout: 8000 });
      await wait(p, 1200);
      show(`panel ${tab}`, names(await panel().innerText()));
    });
  }
  await step('list row', async () => {
    await go(p, '/plantings');
    await wait(p, 1200);
    const row = p.locator('li:visible', { hasText: '1-ci kvartal' }).first();
    show('list row f1k1', clean(await row.innerText()).slice(0, 120));
  });
  // The dialogs: loss and delete from the varieties tab, replant and void from the history tab.
  await step('loss + delete dialogs', async () => {
    await go(p, '/plantings?parcel=f1k1&tab=varieties');
    await panel().waitFor();
    await wait(p, 1000);
    await panel().locator('button[aria-expanded]').first().click();
    await panel().getByRole('button', { name: 'İtki / köçür' }).first().click();
    show('loss dialog', names(await dialog(p).innerText()));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    await panel().getByRole('button', { name: 'Sil', exact: true }).first().click();
    show('delete dialog', names(await dialog(p).innerText()));
    await p.keyboard.press('Escape');
    await wait(p, 400);
  });
  await step('replant + void dialogs', async () => {
    await go(p, '/plantings?parcel=f1k1&tab=history');
    await panel().waitFor();
    await wait(p, 1000);
    await panel().getByRole('button', { name: 'Yenidən əkin' }).first().click();
    show('replant dialog', names(await dialog(p).innerText()));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    await panel().getByRole('button', { name: /Yanlış yazılmış itki qeydini sil/ }).first().click();
    show('void dialog', names(await dialog(p).innerText()));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    show('overflow', await overflow(p));
  });
  await setStubs(p, []);
  await p.context().close();
} finally {
  await browser.close();
}
