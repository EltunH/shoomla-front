// Gate A3-SZ S1 extra edges.
//   app: held answer while another end date loads; failed checks read; non-whole qepik figures (answer rewritten).
//   both: after a close, «Sezonu bağla» on the new season (start = tomorrow).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s1/extra.mjs [proto|app]
import { brief, chromium, open, openClose, read, saveBtn, show } from './lib.mjs';

const side = process.argv[2] ?? 'app';
const browser = await chromium.launch();
try {
  if (side === 'app') {
    // 1. Held answer while the next date loads.
    let p = await open(browser, 'app', 1280);
    await openClose(p);
    const date = p.locator('input[type="date"]').last();
    await date.fill('2000-01-01');
    await p.waitForTimeout(800);
    await date.fill('2026-09-21');
    const seen = [];
    for (const ms of [0, 20, 60, 150, 400]) {
      if (ms) await p.waitForTimeout(ms);
      const b = await brief(p);
      seen.push(`${ms}ms ${b.checks[3]?.slice(0, 80)} | save ${b.save}`);
    }
    show('A1 2000-01-01 then 2026-09-21', seen);
    await p.context().close();

    // 2. The checks read fails.
    p = await open(browser, 'app', 1280);
    await p.route('**/close-checks**', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":{"code":"INTERNAL","message":"x"}}' }));
    await openClose(p);
    await p.waitForTimeout(1500);
    const d = await read(p);
    show('A2 failed read', { body: d && (await p.locator('[role="dialog"]').innerText()).split('\n').slice(0, 6), reason: Boolean(d?.reason), save: (await brief(p))?.save });
    await p.locator('textarea').last().fill('abc').catch(() => {});
    await p.waitForTimeout(300);
    show('A2 failed read + reason abc', (await brief(p))?.save);
    await p.context().close();

    // 3. Non-whole qepik in the answer (backend figures are qepik; the prototype rounds to whole manat, P:14492, P:14499).
    p = await open(browser, 'app', 1280);
    await p.route('**/close-checks**', async (r) => {
      const res = await r.fetch();
      const j = await res.json();
      j.data.harvest.noHarvestCostQepik = 216_840;
      j.data.carry = { costQepik: 41_551 };
      await r.fulfill({ response: res, json: j });
    });
    await openClose(p);
    await p.waitForTimeout(800);
    show('A3 qepik 216840 / 41551', (await brief(p)).checks.filter((t) => /₼/.test(t)));
    // harvest none with a cost of 123456 qepik
    await p.context().close();
    p = await open(browser, 'app', 1280);
    await p.route('**/close-checks**', async (r) => {
      const res = await r.fetch();
      const j = await res.json();
      j.data.harvest = { ok: false, harvestGram: 0, noHarvestCostQepik: 0, seasonCostQepik: 123_456 };
      await r.fulfill({ response: res, json: j });
    });
    await openClose(p);
    await p.waitForTimeout(800);
    show('A3b no harvest, cost 123456 qepik', (await read(p)).rows[0].text);
    await p.context().close();
  }

  // 4. After a close: the new season's dialog.
  const p = await open(browser, side, 1280);
  await openClose(p);
  if (await p.locator('textarea').count()) await p.locator('textarea').last().fill('abc');
  await p.waitForTimeout(400);
  await saveBtn(p).click();
  await p.waitForTimeout(1500);
  await p.getByRole('button', { name: /^Sezonu bağla$/ }).first().click();
  await p.waitForTimeout(900);
  const d = await read(p);
  show('B new season dialog', { title: d?.title?.text, ...(await brief(p)), rows: d?.rows.map((r) => r.text) });
} finally {
  await browser.close();
}
