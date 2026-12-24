// Backend sync, slice B4 (docs/backend/sync-2026-12/b4.md, «Fixes, in order»): attendance, irrigation and lakes on the
// finished backend's answers.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import type { FarmAccess } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { attendanceDaySchema } from '@/features/field-work/schemas';
import { todayIso } from '@/features/field-work/format';
import { irrigationPermissions } from '@/features/irrigation/permissions';
import { useIrrigationViewStore } from '@/features/irrigation/store/useIrrigationViewStore';
import { db } from '@/mocks/db';
import { EMPLOYEES, WORKER_CATEGORIES } from '@/mocks/fieldWork';
import { LAKES } from '@/mocks/fixtures';
import { roleMatrixOf } from '@/mocks/roles';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MENECER = 'menecer@shoomla.az';
type Body = Record<string, unknown>;

/** The bodies sent to `method path`; the mock still answers unless `answer` does. */
function bodiesOf(
  method: 'post' | 'patch' | 'put',
  path: string,
  answer?: (call: number) => Response | undefined,
) {
  const bodies: Body[] = [];
  server.use(
    http[method](`${v1}${path}`, async ({ request }) => {
      bodies.push((await request.clone().json()) as Body);
      return answer?.(bodies.length);
    }),
  );
  return bodies;
}
const refusal = (rule: string, field: string) =>
  HttpResponse.json(
    { error: { code: 'VALIDATION', message: 'refused', requestId: 'r', rule, details: { field } } },
    { status: 422 },
  );

async function openIrrigation(tab: 'schedule' | 'journal' | 'lakes', email = SAHIB) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const app = renderApp(MODULE_PATHS.irrigation);
  await app.user.click(await screen.findByRole('tab', { name: t(`irrigation.tabs.${tab}`) }));
  return app;
}
const lakeCard = async (name: string) =>
  (
    await within(await screen.findByRole('list', { name: t('irrigation.lakes.list') })).findByText(
      name,
    )
  ).closest('li')!;
async function openLake(name: string, email = SAHIB) {
  const app = await openIrrigation('lakes', email);
  await app.user.click(
    within(await lakeCard(name)).getByRole('button', { name: t('irrigation.lakes.edit') }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: t('irrigation.lakes.form.edit') }),
  );
  return { ...app, dialog };
}
type LakeForm = Awaited<ReturnType<typeof openLake>>;
const saveLake = ({ user, dialog }: Pick<LakeForm, 'user' | 'dialog'>) =>
  user.click(dialog.getByRole('button', { name: t('irrigation.lakes.form.save') }));

async function openNewLake() {
  const app = await openIrrigation('lakes');
  await app.user.click(await screen.findByRole('button', { name: t('irrigation.lakes.add') }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('irrigation.lakes.form.new') }),
  );
  await app.user.type(dialog.getByRole('textbox', { name: /^Ad/ }), 'Sahil');
  return { ...app, dialog };
}

describe('F-6b a lake edit keeps the served kvartals the user did not touch', () => {
  /** «Göl №2» serves f1k1, f1k3 and an archived kvartal; a log drew from it on f1k2, which it does not serve. */
  function serveArchived() {
    const lake = LAKES.find((item) => item.id === 'lake-f1-2')!;
    const archived = { ...db.parcels.find((item) => item.id === 'f1k3')!, id: 'f1k-old' };
    db.parcels.push({ ...archived, status: 'ARCHIVED' });
    lake.parcelIds = ['f1k1', 'f1k3', 'f1k-old'];
    db.irrigationLogs.push({
      ...db.irrigationLogs.find((log) => log.farmId === 'f1' && log.cancelledAt === null)!,
      id: 'log-f1k2',
      parcelId: 'f1k2',
      lakeId: lake.id,
    });
    return lake;
  }

  test('a changed note sends no `parcelIds`: the stored set stays, twice', async () => {
    const lake = serveArchived();
    const bodies = bodiesOf('patch', '/lakes/:id');
    const { user, dialog } = await openLake('Göl №2');
    const note = dialog.getByRole('textbox', { name: t('irrigation.lakes.form.note') });
    await user.type(note, ' 1');
    await saveLake({ user, dialog });
    await waitFor(() => expect(lake.note).toBe('Yayda quyudan doldurulur 1'));
    expect(bodies[0]).not.toHaveProperty('parcelIds');
    expect(lake.parcelIds).toEqual(['f1k1', 'f1k3', 'f1k-old']);
    // A kvartal ticked and unticked again is no change either.
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(
      within(await lakeCard('Göl №2')).getByRole('button', { name: t('irrigation.lakes.edit') }),
    );
    const again = within(
      await screen.findByRole('dialog', { name: t('irrigation.lakes.form.edit') }),
    );
    const chip = again.getByRole('button', { name: 'Alma bağı · 1-ci kvartal' });
    await user.click(chip);
    await user.click(chip);
    await saveLake({ user, dialog: again });
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[1]).not.toHaveProperty('parcelIds');
    expect(lake.parcelIds).toEqual(['f1k1', 'f1k3', 'f1k-old']);
  });

  test('a changed kvartal sends the ticked ones', async () => {
    const bodies = bodiesOf('patch', '/lakes/:id');
    const { user, dialog } = await openLake('Göl №2');
    await user.click(dialog.getByRole('button', { name: 'Alma bağı · 2-ci kvartal' }));
    await saveLake({ user, dialog });
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]?.parcelIds).toEqual(['f1k1', 'f1k2', 'f1k3']);
  });
});

describe('F-3 the search takes 2 characters', () => {
  test.each(['journal', 'schedule'] as const)(
    '%s: one letter is no filter, two are',
    async (tab) => {
      const path =
        tab === 'journal' ? /\/irrigation\/journal(\/summary)?$/ : /\/irrigation\/plans$/;
      const { user } = await openIrrigation(tab);
      const list = t(tab === 'journal' ? 'irrigation.journal.list' : 'irrigation.plans.list');
      await screen.findByRole('list', { name: list });
      const reads = recordRequests('GET', path);
      const box = screen.getByRole('searchbox');
      expect(box).toHaveAttribute('maxlength', '100');
      await user.type(box, 'a');
      await new Promise((done) => setTimeout(done, 500));
      expect(screen.getByRole('list', { name: list })).toBeInTheDocument();
      expect(reads.filter((url) => new URL(url).searchParams.has('q'))).toEqual([]);
      expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
      await user.type(box, 'l');
      await waitFor(() =>
        expect(reads.some((url) => new URL(url).searchParams.get('q') === 'al')).toBe(true),
      );
      useIrrigationViewStore.setState({ view: null });
    },
  );
});

describe('F-1 a day that names a person who left', () => {
  const day = todayIso();
  /** Today's record of f1 with two people, one of them switched off since. */
  function leaver() {
    const [gone, stays] = EMPLOYEES.filter((item) => item.farmId === 'f1' && item.active);
    db.attendanceDays = [
      {
        ...db.attendanceDays.find((item) => item.id === 'att-f1-today')!,
        staffIds: [gone!.id, stays!.id],
        crews: [],
      },
    ];
    return { gone: gone!, stays: stays! };
  }
  async function openDay(email = SAHIB) {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(email);
    const app = renderApp(MODULE_PATHS.fieldWork);
    await app.user.click(
      await screen.findByRole('button', { name: t('fieldWork.tabs.attendance') }),
    );
    await app.user.click(
      await screen.findByRole('button', { name: t('fieldWork.attendance.write') }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') }),
    );
    return { ...app, dialog };
  }
  const save = ({ user, dialog }: Awaited<ReturnType<typeof openDay>>) =>
    user.click(dialog.getByRole('button', { name: t('fieldWork.attendance.save') }));

  test('is named under the staff, unticked by a click, and the day saves', async () => {
    const { gone, stays } = leaver();
    gone.active = false;
    try {
      const view = await openDay();
      expect(await view.dialog.findByText(t('fieldWork.attendance.staffGone'))).toBeInTheDocument();
      await view.user.click(
        view.dialog.getByRole('button', {
          name: t('fieldWork.attendance.staffGoneRemove', {
            name: `${gone.name} ${gone.surname ?? ''}`.trim(),
          }),
        }),
      );
      expect(view.dialog.queryByText(t('fieldWork.attendance.staffGone'))).toBeNull();
      await save(view);
      await waitFor(() => expect(db.attendanceDays[0]?.staffIds).toEqual([stays.id]));
    } finally {
      gone.active = true;
    }
  });

  test('switched off while the form is open: the refusal says so and the person shows', async () => {
    const { gone } = leaver();
    try {
      const view = await openDay();
      await view.dialog.findByText(new RegExp(`\\(2 / `));
      gone.active = false;
      await view.user.type(
        view.dialog.getByPlaceholderText(t('fieldWork.attendance.note')),
        'düzəliş',
      );
      await save(view);
      expect(await screen.findByText(t('fieldWork.attendance.staffRefused'))).toBeInTheDocument();
      expect(await view.dialog.findByText(t('fieldWork.attendance.staffGone'))).toBeInTheDocument();
    } finally {
      gone.active = true;
    }
  });

  test('a category switched off, and one not paid by the day: the line says which', async () => {
    leaver();
    const category = WORKER_CATEGORIES.find((item) => item.id === 'wc-f1-hemyeli')!;
    db.attendanceDays[0]!.crews = [{ categoryId: category.id, gender: 'MALE', count: 2 }];
    category.active = false;
    try {
      const view = await openDay();
      await view.user.type(
        view.dialog.getByPlaceholderText(t('fieldWork.attendance.note')),
        'düzəliş',
      );
      await save(view);
      expect(await view.dialog.findByText(t('fieldWork.attendance.crewGone'))).toBeInTheDocument();
      bodiesOf('put', '/attendance-days/:day', () =>
        refusal('3.6.4-14-crew', 'crews[0].categoryId'),
      );
      await save(view);
      expect(
        await view.dialog.findByText(t('fieldWork.attendance.crewNotDaily')),
      ).toBeInTheDocument();
    } finally {
      category.active = true;
    }
  });

  test('F-8 the note stops at 200 characters; F-6 a save reads the salaries again', async () => {
    leaver();
    const { user, dialog } = await openDay();
    const note = dialog.getByPlaceholderText(t('fieldWork.attendance.note'));
    expect(note).toHaveAttribute('maxlength', '200');
    await user.type(note, 'qeyd');
    await user.click(dialog.getByRole('button', { name: t('fieldWork.attendance.save') }));
    await waitFor(() => expect(db.attendanceDays[0]?.note).toBe('qeyd'));
    expect(db.attendanceDays[0]?.day).toBe(day);
  });
});

describe('F-2 the month sheet', () => {
  test('days newest first, people by days worked, whatever order the answer has', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    const { user } = renderApp(MODULE_PATHS.fieldWork);
    await user.click(await screen.findByRole('button', { name: t('fieldWork.tabs.attendance') }));
    fireEvent.change(await screen.findByLabelText(t('fieldWork.attendance.month')), {
      target: { value: '2026-10' },
    });
    await screen.findByText(formatDate('2026-10-26'));
    const section = (title: 'dayTitle' | 'staffTitle') =>
      screen.getByRole('heading', { name: t(`fieldWork.attendance.${title}`) }).closest('section')!;
    const shown = [...section('dayTitle').textContent.matchAll(/\d\d\.10\.2026/g)].map(([x]) => x);
    expect(shown.length).toBeGreaterThan(2);
    expect(shown).toEqual([...shown].sort().reverse());
    const worked = [...section('staffTitle').textContent.matchAll(/(\d+) gün işdə/g)].map(
      ([, count]) => Number(count),
    );
    expect(Math.max(...worked)).toBeGreaterThan(0);
    expect(worked).toEqual([...worked].sort((a, b) => b - a));
  });

  test('«Bütün bağlar»: a category is its farm’s own row and names the farm', async () => {
    useFarmScopeStore.setState({ selection: 'all' });
    signInAs(SAHIB);
    const { user } = renderApp(MODULE_PATHS.fieldWork);
    await user.click(await screen.findByRole('button', { name: t('fieldWork.tabs.attendance') }));
    for (const farm of ['Quba Bağı', 'Şamaxı Bağı']) {
      expect(
        await screen.findByText(new RegExp(`Həmyəlidən gələnlər \\(${farm}\\) — kişi × 20`)),
      ).toBeInTheDocument();
    }
  });
});

describe('F-5 who may write a lake (farm-cells.ts:231, farm-cells.spec.ts:150, 333)', () => {
  const entry = (role: string, registry: string, irrigation: string, toggle: boolean) => {
    const manager = {
      ...Object.fromEntries(Object.keys(roleMatrixOf('f1')[0]!.modules).map((id) => [id, 'none'])),
      fieldWork: 'full',
      registry,
      irrigation,
    };
    return [
      {
        farmId: 'f1',
        role,
        modules: manager,
        toggles: toggle ? ['irrigation.VOID_LAKES'] : [],
      } as unknown as FarmAccess,
    ];
  };
  test.each([
    // role, registry, irrigation, VOID_LAKES -> [add / edit, archive]
    ['MANAGER', 'full', 'full', true, [true, true]],
    ['MANAGER', 'full', 'full', false, [true, false]],
    ['MANAGER', 'view', 'full', true, [false, false]],
    ['MANAGER', 'none', 'full', true, [false, false]],
    ['MANAGER', 'full', 'view', true, [true, true]],
    ['MANAGER', 'full', 'none', true, [true, false]],
    ['OPERATOR', 'none', 'full', true, [true, true]],
    ['OPERATOR', 'view', 'full', true, [false, false]],
    ['OPERATOR', 'full', 'full', true, [true, true]],
    ['AGRONOMIST', 'none', 'view', true, [false, false]],
    ['VIEWER', 'full', 'view', true, [true, true]],
    ['OWNER', 'full', 'full', true, [true, true]],
  ] as const)(
    '%s registry %s, irrigation %s, toggle %s',
    (role, registry, irrigation, on, want) => {
      const rights = irrigationPermissions(entry(role, registry, irrigation, on), 'f1');
      expect([rights.canWriteLakes, rights.canVoidLakes]).toEqual(want);
      expect(irrigationPermissions(entry(role, registry, irrigation, on), null)).toMatchObject({
        canWriteLakes: false,
        canVoidLakes: false,
      });
    },
  );

  test('the Menecer with Reyestr «Baxır»: no lake button, still «Suvarma yaz»', async () => {
    roleMatrixOf('f1').find((item) => item.role === 'MANAGER')!.modules.registry = 'VIEW';
    const { user } = await openIrrigation('lakes', MENECER);
    await lakeCard('Göl №1');
    expect(screen.queryByRole('button', { name: t('irrigation.lakes.add') })).toBeNull();
    expect(screen.queryByRole('button', { name: t('irrigation.lakes.edit') })).toBeNull();
    expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: t('irrigation.tabs.journal') }));
    expect(await screen.findByRole('button', { name: t('irrigation.log.add') })).toBeEnabled();
    expect(screen.queryByText(t('common.readOnlyRole'))).toBeNull();
  });
});

describe('F-4, F-7 the new lake, log and schedule', () => {
  test('a retry keeps its `clientUuid`, a changed lake gets a new one', async () => {
    const bodies = bodiesOf('post', '/lakes', (call) =>
      call < 3 ? HttpResponse.error() : undefined,
    );
    const view = await openNewLake();
    await saveLake(view);
    await waitFor(() => expect(bodies).toHaveLength(1));
    await waitFor(() =>
      expect(
        view.dialog.getByRole('button', { name: t('irrigation.lakes.form.save') }),
      ).toBeEnabled(),
    );
    await saveLake(view);
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[1]?.clientUuid).toBe(bodies[0]?.clientUuid);
    await view.user.type(
      view.dialog.getByRole('textbox', { name: t('irrigation.lakes.form.note') }),
      'yeni',
    );
    await saveLake(view);
    await waitFor(() => expect(bodies).toHaveLength(3));
    expect(bodies[2]?.clientUuid).not.toBe(bodies[0]?.clientUuid);
  });

  test('a volume and a side over the limit are said before the save; the product of the sides by the backend', async () => {
    const bodies = bodiesOf('post', '/lakes');
    const view = await openNewLake();
    const { user, dialog } = view;
    const volume = dialog.getByRole('textbox', { name: t('irrigation.lakes.form.volumeLabel') });
    await user.type(volume, '1000000001');
    await saveLake(view);
    expect(
      await screen.findByText(
        t('irrigation.lakes.form.tooLarge', { field: 'Həcm', max: '1 000 000 000 m³' }),
      ),
    ).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: t('irrigation.lakes.form.byDimensions') }));
    await user.type(dialog.getByRole('textbox', { name: 'en, m' }), '10001');
    await user.type(dialog.getByRole('textbox', { name: 'uzunluq, m' }), '10000');
    await user.type(dialog.getByRole('textbox', { name: 'dərinlik, m' }), '100');
    await saveLake(view);
    expect(
      await screen.findByText(
        t('irrigation.lakes.form.tooLarge', { field: 'En', max: '10 000 m' }),
      ),
    ).toBeInTheDocument();
    expect(bodies).toHaveLength(0);
    await user.clear(dialog.getByRole('textbox', { name: 'en, m' }));
    await user.type(dialog.getByRole('textbox', { name: 'en, m' }), '10000');
    await saveLake(view);
    expect(await screen.findByText(t('irrigation.refused.volume'))).toBeInTheDocument();
  });

  test.each([
    ['3.10.5-fk', 'parcelId', 'parcel'],
    ['3.10.5-fk', 'lakeId', 'lake'],
    ['3.6.5-responsible', 'responsibleId', 'person'],
    ['3.0.9-3', 'irrigatedOn', 'future'],
  ] as const)('a log refused by %s on %s has its text', async (rule, field, key) => {
    const bodies = bodiesOf('post', '/irrigation/logs', () => refusal(rule, field));
    const { user } = await openIrrigation('journal');
    await user.click(await screen.findByRole('button', { name: t('irrigation.log.add') }));
    const dialog = within(await screen.findByRole('dialog', { name: t('irrigation.log.add') }));
    await dialog.findByRole('option', { name: 'Alma bağı · 1-ci kvartal' });
    await user.selectOptions(dialog.getByRole('combobox', { name: /^Kvartal/ }), 'f1k1');
    await user.type(dialog.getByRole('textbox', { name: /^Neçə saat|saat/i }), '2');
    const press = () => user.click(dialog.getByRole('button', { name: t('irrigation.log.save') }));
    await press();
    expect(
      await screen.findByText(t(`irrigation.refused.${key}`, { term: 'kvartal', Term: 'Kvartal' })),
    ).toBeInTheDocument();
    // F-4: the same body again keeps the key, another one takes a new.
    await press();
    await waitFor(() => expect(bodies).toHaveLength(2));
    await user.type(dialog.getByRole('textbox', { name: /saat/i }), '1');
    await press();
    await waitFor(() => expect(bodies).toHaveLength(3));
    expect(bodies[1]?.clientUuid).toBe(bodies[0]?.clientUuid);
    expect(bodies[2]?.clientUuid).not.toBe(bodies[0]?.clientUuid);
  });
});

test('F-10 the writer and the approver still show when an answer names them (owner 2026-11-30)', async () => {
  const record = db.attendanceDays.find((item) => item.id === 'att-f1-today')!;
  const { approvedById: _approvedById, ...stored } = record;
  const answer = { ...stored, createdAt: stored.updatedAt, approvedBy: 'u-owner' };
  expect(attendanceDaySchema.parse(answer).updatedByName).toBe(record.updatedByName);
  server.use(
    http.get(`${v1}/attendance-days`, () =>
      HttpResponse.json({
        data: [answer],
        meta: { page: 1, limit: 100, total: 1, totalCapped: false },
      }),
    ),
  );
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(SAHIB);
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await user.click(await screen.findByRole('button', { name: t('fieldWork.tabs.attendance') }));
  expect(
    await screen.findByText(new RegExp(`günəmuzd — ${record.updatedByName}$`)),
  ).toBeInTheDocument();
});
