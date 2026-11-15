// Gate RP round 1: the Kassa «Alacaq / Verəcək — kənar» figures of the Quba parties, to compare with the Registry list,
// detail and delete block (RP2 I-12 / I-13 «the Kassa's own figure»).
// Usage: node scripts/parity/gate-registry-parties-rp/kassa.mjs
import { chromium, log, openApp, settle } from './lib.mjs';

const browser = await chromium.launch();
try {
  for (const section of ['receivable', 'payable']) {
    const p = await openApp(browser, `/finance?tab=cash&section=${section}`, 1280);
    await settle(p);
    const text = await p.evaluate(() => document.querySelector('main').innerText);
    log(
      section,
      text
        .split('\n')
        .map((t) => t.trim())
        .filter(Boolean)
        .flatMap((t, i, all) => (/^(Bakı Marketləri ASC|Aaf Meyvə MMC|AgroKimya MMC|Box Pak MMC|Yara Azerbaijan)$/.test(t) ? [all.slice(i, i + 4).join(' | ')] : [])),
    );
    await p.context().close();
  }
} finally {
  await browser.close();
}
