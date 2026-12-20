import { expect, test } from '@playwright/test';

// Smoke E2E across the six modules added after the initial 7-spec suite:
// Dashboard, Agronomy, Irrigation, Machinery, Alerts, and Audit (desktop + phone).
// Six full page loads: about 20 s alone, past 30 s twice in a loaded pre-push run (2026-12-20), so 60 s.
test.describe.configure({ timeout: 60_000 });
test('owner opens Dashboard, Agronomy, Irrigation, Machinery, Alerts and Audit cleanly', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    const isSignedOutRefresh = message.location().url.includes('/v1/auth/refresh');
    if (message.type() === 'error' && !isSignedOutRefresh) consoleErrors.push(message.text());
  });

  await page.goto('/login');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: /İdarə paneli|Günün xülasəsi/i })).toBeVisible();

  const routes: Array<{ path: string; role: 'heading' | 'tablist'; name: RegExp }> = [
    { path: '/agronomy', role: 'heading', name: /Aqronom tövsiyələri/i },
    { path: '/irrigation', role: 'heading', name: /Suvarma/i },
    { path: '/machinery', role: 'tablist', name: /Texnika/i },
    { path: '/alerts', role: 'heading', name: /Xəbərdarlıqlar/i },
    { path: '/audit', role: 'heading', name: /Audit jurnalı/i },
  ];

  for (const item of routes) {
    await page.goto(item.path);
    await expect(page.getByRole(item.role, { name: item.name }).first()).toBeVisible();
  }

  expect(consoleErrors).toEqual([]);
});
