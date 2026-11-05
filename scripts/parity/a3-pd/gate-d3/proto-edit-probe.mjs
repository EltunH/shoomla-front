// A3-PD D3 gate round 1: how the prototype panel opens a planting card for «Redaktə» (probe).
import { chromium, openPlantings } from '../h.mjs';

const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, 'proto', 1280);
  await p.locator('[data-screen-label="Kvartallar"] .agri-row').filter({ hasText: '1-ci kvartal' }).first().click();
  await p.waitForTimeout(800);
  const rows = p.locator('[data-screen-label="Kvartal detalı"] .agri-row');
  console.log('rows', await rows.count(), JSON.stringify((await rows.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').slice(0, 80))));
  console.log('redakte', await p.getByRole('button', { name: 'Redaktə' }).count());
} finally {
  await browser.close();
}
