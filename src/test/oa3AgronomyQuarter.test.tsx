import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { nameKey } from '@/shared/lib/nameKeys';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// Slice OA3 (docs/inventory/drafts/oa3-agronomy-quarter.md, B1 .. B11): owner Q688 b, the kvartal of «Yeni tövsiyə» is
// optional with a first «— bütün bağ» choice; a save without one sends no `parcelId`; the card says «bütün bağ».

const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const ADD = '+ Tövsiyə yaz';
const TITLE = 'Yeni tövsiyə';
const SAVE = 'Tövsiyəni yaz';

type Body = Record<string, unknown>;

const mutableEnv = env as { isApiMocking: boolean };
beforeEach(() => {
  mutableEnv.isApiMocking = true;
});
afterEach(() => {
  mutableEnv.isApiMocking = false;
});

function bodiesOf(path: string) {
  const bodies: Body[] = [];
  server.use(
    http.post(`${v1}${path}`, async ({ request }) => {
      bodies.push((await request.clone().json()) as Body);
    }),
  );
  return bodies;
}

async function openForm(email = SAHIB, selection: string | null = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  renderApp(MODULE_PATHS.agronomy);
  fireEvent.click(await screen.findByRole('button', { name: ADD }));
  return screen.findByRole('dialog', { name: TITLE });
}

const parcelSelect = (dialog: HTMLElement) =>
  within(dialog).getByLabelText<HTMLSelectElement>(/^Kvartal|^Parsel/);
const select = (dialog: HTMLElement, label: RegExp) =>
  within(dialog).getByLabelText<HTMLSelectElement>(label);
const line = (dialog: HTMLElement) => within(dialog).queryByTestId('agro-missing');
const save = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: SAVE });

async function pickByText(target: () => HTMLSelectElement, text: string) {
  await waitFor(() => {
    expect([...target().options].map((option) => option.textContent)).toContain(text);
  });
  const option = [...target().options].find((item) => item.textContent === text)!;
  fireEvent.change(target(), { target: { value: option.value } });
}

/** Target and one preparation, the kvartal left on the whole orchard. */
async function fillWithoutParcel(dialog: HTMLElement) {
  await pickByText(() => select(dialog, /^Hədəf \(nəyə qarşı\)/), 'Unlu şeh');
  await pickByText(
    () => within(dialog).getAllByLabelText<HTMLSelectElement>('Preparat')[0]!,
    'Topaz 100 EC',
  );
}

const cards = async () =>
  within(await screen.findByRole('list', { name: 'Aqronom tövsiyələri' })).getAllByRole('listitem');

describe('OA3 the optional kvartal of «Yeni tövsiyə» (Q688 b)', () => {
  test('T1 B1, B2: the first choice is the whole orchard, the label has no «*», the line no longer asks for the kvartal', async () => {
    const dialog = await openForm();
    expect(parcelSelect(dialog)).toHaveValue('');
    expect(parcelSelect(dialog).options[0]).toHaveTextContent('— bütün bağ (hər kvartal)');
    expect(within(dialog).getByText('Kvartal').closest('label')?.textContent).not.toContain('*');
    expect(line(dialog)).toHaveTextContent('Doldurun: hədəf, preparat');
    await fillWithoutParcel(dialog);
    expect(line(dialog)).not.toBeInTheDocument();
    expect(save(dialog)).not.toHaveAttribute('aria-disabled');
  });

  test('T2 B7: the orchard own term names the choice (Böyük Bağ: «Parsel»)', async () => {
    const dialog = await openForm('sezon@shoomla.az', 'f5');
    await waitFor(() => {
      expect(parcelSelect(dialog).options[0]).toHaveTextContent('— bütün bağ (hər parsel)');
    });
  });

  test('T3 B3, B10: a whole-orchard save sends no parcelId; the new card names «bütün bağ»', async () => {
    const bodies = bodiesOf('/agro-tasks');
    const dialog = await openForm();
    await fillWithoutParcel(dialog);
    fireEvent.change(within(dialog).getByLabelText('Qeyd'), {
      target: { value: 'OA3 bütün bağa' },
    });
    fireEvent.click(save(dialog));
    await waitFor(() => {
      expect(bodies).toHaveLength(1);
    });
    expect(Object.keys(bodies[0]!)).not.toContain('parcelId');
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: TITLE })).not.toBeInTheDocument();
    });
    const made = await waitFor(async () => {
      const found = (await cards()).find((item) => item.textContent.includes('OA3 bütün bağa'));
      expect(found).toBeDefined();
      return found!;
    });
    expect(made.textContent).toMatch(/· Quba Bağı · bütün bağ · yazdı:/);
  });

  test('T4 B4: on the real backend path the body holds only clientUuid, farmId, priority, text', async () => {
    mutableEnv.isApiMocking = false;
    server.use(http.post(`${v1}/agro-tasks`, () => apiError(403, 'FORBIDDEN_SCOPE', 'stop')));
    const bodies = bodiesOf('/agro-tasks');
    const dialog = await openForm();
    await fillWithoutParcel(dialog);
    fireEvent.click(save(dialog));
    await waitFor(() => {
      expect(bodies).toHaveLength(1);
    });
    expect(Object.keys(bodies[0]!).sort()).toEqual(['clientUuid', 'farmId', 'priority', 'text']);
  });

  test('T5 B5: a kvartal picked, then the whole orchard again: no Sort field, no parcelId', async () => {
    const bodies = bodiesOf('/agro-tasks');
    const dialog = await openForm();
    await pickByText(() => parcelSelect(dialog), 'Alma bağı · 1-ci kvartal');
    await waitFor(() => {
      expect(
        within(dialog).queryByRole('button', { expanded: false, name: /Bütün sortlar/ }),
      ).toBeInTheDocument();
    });
    fireEvent.change(parcelSelect(dialog), { target: { value: '' } });
    expect(parcelSelect(dialog)).toHaveValue('');
    expect(within(dialog).queryByRole('button', { name: /Bütün sortlar/ })).not.toBeInTheDocument();
    await fillWithoutParcel(dialog);
    fireEvent.click(save(dialog));
    await waitFor(() => {
      expect(bodies).toHaveLength(1);
    });
    expect(Object.keys(bodies[0]!)).not.toContain('parcelId');
    expect(Object.keys(bodies[0]!)).not.toContain('varietyIds');
  });

  test('T6 B10, B11: a backend row without a kvartal reads «bütün bağ»; the search finds it', async () => {
    server.use(
      http.get(`${v1}/agro-tasks`, () =>
        HttpResponse.json({
          data: [
            {
              id: 'oa3-whole',
              createdAt: '2026-11-01T08:00:00.000Z',
              updatedAt: '2026-11-01T08:00:00.000Z',
              farmId: 'f1',
              parcelId: null,
              taskDate: '2026-11-01',
              text: 'Bağ boyu baxış',
              priority: 'NORMAL',
              status: 'OPEN',
              authorName: 'Zaur Əliyev',
              doneByName: null,
              doneAt: null,
              doneNote: null,
            },
            {
              id: 'oa3-parcel',
              createdAt: '2026-11-01T08:00:00.000Z',
              updatedAt: '2026-11-01T08:00:00.000Z',
              farmId: 'f1',
              parcelId: 'f1k2',
              taskDate: '2026-11-01',
              text: 'Kvartal baxışı',
              priority: 'NORMAL',
              status: 'OPEN',
              authorName: 'Zaur Əliyev',
              doneByName: null,
              doneAt: null,
              doneNote: null,
            },
          ],
          meta: { page: 1, limit: 100, total: 2, totalCapped: false, openCount: 2, lateCount: 0 },
        }),
      ),
    );
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    renderApp(MODULE_PATHS.agronomy);
    expect(
      await screen.findByText('01.11.2026 · Quba Bağı · bütün bağ · yazdı: Zaur Əliyev'),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/^Tövsiyə axtar/), {
      target: { value: 'bütün bağ' },
    });
    await waitFor(async () => {
      const shown = await cards();
      expect(shown).toHaveLength(1);
      expect(nameKey(shown[0]!.textContent)).toContain(nameKey('Bağ boyu baxış'));
    });
  });
});
