// Gate BG4 round 1 fixes (docs/inventory/gates/bg4-field-work-irrigation.md). Each block names its finding and the
// behaviour-table line it was added to (docs/inventory/drafts/irrigation-ir.md, bw8g-field-work-attendance.md).
import { screen, within } from '@testing-library/react';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

vi.setConfig({ testTimeout: 30_000 });

async function openLakes(email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const app = renderApp(MODULE_PATHS.irrigation);
  await app.user.click(await screen.findByRole('tab', { name: 'Göllər' }));
  return app;
}
const lakeCard = async (name: string) =>
  (await within(await screen.findByRole('list', { name: 'Göllər' })).findByText(name)).closest(
    'li',
  )!;

describe('G-1: the dimensions → volume line (P:3626, P:10448; AN-324, BR-81)', () => {
  test('L-G1 the saved lake: «= 12 000 m³» from the backend; other dimensions «= — m³»; one empty: the hint', async () => {
    const app = await openLakes();
    await app.user.click(within(await lakeCard('Göl №1')).getByRole('button', { name: 'Redaktə' }));
    const dialog = await screen.findByRole('dialog', { name: 'Gölü redaktə et' });
    expect(within(dialog).getByText('= 12 000 m³')).toBeInTheDocument();
    const depth = within(dialog).getByRole('textbox', { name: 'dərinlik, m' });
    await app.user.clear(depth);
    await app.user.type(depth, '4');
    expect(within(dialog).getByText('= — m³')).toBeInTheDocument();
    expect(within(dialog).queryByText(/12 000/)).toBeNull();
    await app.user.clear(depth);
    expect(within(dialog).getByText('en × uzunluq × dərinlik (m)')).toBeInTheDocument();
    await app.user.type(depth, '3');
    expect(within(dialog).getByText('= 12 000 m³')).toBeInTheDocument();
  });
});
