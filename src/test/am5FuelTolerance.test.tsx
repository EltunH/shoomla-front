// AM5 T1 (inventory docs/inventory/drafts/am5-texnika-alerts-tolerance.md AM5-1 .. AM5-6, B5-1 .. B5-3): the fuel count
// tolerance in Reyestr › Tənzimləmələr is live now that Texnika reads it (Q339 b: it waited for Texnika); a whole
// number 0..100 (Q517 a), written by the Sahib through `PATCH /v1/farm-settings` (farm-settings.controller.ts:55).
import { fireEvent, screen, waitFor } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const FUEL = 'Yanacaq sayım toleransı (%)';
const RANGE = '0–100 arası tam ədəd yazın.';

function countPatches() {
  const bodies: Record<string, unknown>[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'PATCH' && new URL(request.url).pathname === '/v1/farm-settings')
      void request
        .clone()
        .json()
        .then((body: Record<string, unknown>) => bodies.push(body));
  });
  return bodies;
}

async function openSettings(email = 'sahib@shoomla.az', farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  renderApp('/registry/config');
  await screen.findByRole('heading', { name: 'Bağ & Torpaq defaultları' });
}
const field = () => screen.getByRole('textbox', { name: FUEL });

describe('AM5 T1: the tolerance row writes 0..100 for the Sahib (B5-1 .. B5-3)', () => {
  test('B5-1: enabled with the stored value, no «tezliklə»; 5 on blur saves with the toast', async () => {
    const bodies = countPatches();
    await openSettings();
    expect(field()).toHaveProperty('disabled', false);
    expect(field()).toHaveProperty('value', '2');
    // No `ComingSoon` wrapper (its title is the «tezliklə» hint).
    expect(field().closest(`[title="${i18n.t('common.soon')}"]`)).toBeNull();
    fireEvent.change(field(), { target: { value: '5' } });
    fireEvent.blur(field());
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ farmId: 'f1', fuelTolPct: 5 });
    expect(FARM_SETTINGS.f1?.fuelTolPct).toBe(5);
    await waitFor(() => expect(field()).toHaveProperty('value', '5'));
  });

  test('0 and 100 are the edges and save (Enter)', async () => {
    const bodies = countPatches();
    await openSettings();
    fireEvent.change(field(), { target: { value: '0' } });
    fireEvent.keyDown(field(), { key: 'Enter' });
    await waitFor(() => expect(FARM_SETTINGS.f1?.fuelTolPct).toBe(0));
    fireEvent.change(field(), { target: { value: '100' } });
    fireEvent.keyDown(field(), { key: 'Enter' });
    await waitFor(() => expect(FARM_SETTINGS.f1?.fuelTolPct).toBe(100));
    expect(bodies.map((body) => body.fuelTolPct)).toEqual([0, 100]);
  });

  test.each([
    ['abc', RANGE],
    ['-1', RANGE],
    ['2.5', RANGE],
    ['101', RANGE],
    ['  ', i18n.t('validation.required')],
  ])('B5-2: «%s» is the field message, nothing sent', async (value, message) => {
    const bodies = countPatches();
    await openSettings();
    fireEvent.change(field(), { target: { value } });
    fireEvent.blur(field());
    expect(await screen.findByText(message)).toBeTruthy();
    expect(field().getAttribute('aria-invalid')).toBe('true');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(bodies).toHaveLength(0);
  });

  test.each(['muhasib@shoomla.az', 'menecer@shoomla.az'])(
    'B5-3: %s sees the value as text, no input',
    async (email) => {
      await openSettings(email);
      expect(screen.queryByRole('textbox', { name: FUEL })).toBeNull();
      expect(screen.getByText(FUEL)).toBeTruthy();
    },
  );

  test('AM5-6: «Bütün bağlar» asks for an orchard on this row too', async () => {
    useFarmScopeStore.setState({ selection: 'all' });
    signInAs('teskilat@shoomla.az');
    renderApp('/registry/config');
    await screen.findByRole('heading', { name: 'Bağ & Torpaq defaultları' });
    expect(screen.queryByRole('textbox', { name: FUEL })).toBeNull();
  });
});
