import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { fieldWorkApi } from '@/features/field-work/api/fieldWorkApi';
import { db } from '@/mocks/db';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { configureApiAuth, isApiError } from '@/shared/api';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// AV1 (docs/inventory/drafts/av1-shell-fieldwork.md): audit rows AR-20, AR-22, FW-18, FW-21, M-13. Layout rows pin the
// class here; their evidence is the live geometry (scripts/parity/av/out/av1-*.txt).

const t = i18n.t.bind(i18n);
const byDoc = (docNo: string) => db.workEntries.find((entry) => entry.docNo === docNo)!;
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;
const classesOf = (element: Element) => element.getAttribute('class')?.split(/\s+/) ?? [];

async function openJournal() {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await user.click(clear);
  await screen.findByText('Sİ-001');
  return user;
}

async function openComplete(docNo: string) {
  const user = await openJournal();
  await user.click(
    within(rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  return screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
}

describe('AR-20 nav rows (P:8606)', () => {
  test('a module row is 12px tall-padded on the phone and 10px from 820 px; «Çıxış» keeps 10px', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(MODULE_PATHS.dashboard);
    const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
    const row = within(nav).getByRole('link', { name: t('shell.nav.dashboard') });
    expect(classesOf(row)).toEqual(expect.arrayContaining(['py-3', 'md:py-[10px]']));
    expect(classesOf(row)).not.toContain('py-[10px]');
    const logout = screen.getAllByRole('button', { name: t('auth.logout') })[0]!;
    expect(classesOf(logout)).toContain('py-[10px]');
  });
});

describe('AR-22 login column (P:8527, P:8532, P:90-93)', () => {
  test('the form column takes its content height on the phone; the brand bar logo is 40px there', async () => {
    renderApp(ROUTES.login);
    await screen.findByRole('heading', { name: t('auth.loginTitle') });
    expect(classesOf(screen.getByRole('main'))).not.toContain('flex-1');
    expect(classesOf(screen.getAllByRole('img', { name: 'Shoomla' })[0]!)).toEqual(
      expect.arrayContaining(['h-10', 'md:h-9']),
    );
  });
});

describe('FW-18 journal actions column (P:63)', () => {
  test('the «Əməliyyat» column is pinned only from 820 px', async () => {
    await openJournal();
    const head = screen.getByRole('columnheader', { name: t('fieldWork.journal.columns.actions') });
    const cell = rowOf('Sİ-014').lastElementChild!;
    for (const element of [head, cell]) {
      expect(classesOf(element)).toEqual(expect.arrayContaining(['md:sticky', 'md:end-0']));
      expect(classesOf(element)).not.toContain('sticky');
      expect(classesOf(element)).not.toContain('end-0');
    }
  });
});

describe('FW-21 dose header and the no-recommendation box (P:14917, P:15094-15103, owner Q713 a)', () => {
  test('a spray with no recommendation shows «hədd ±20%» and the box at open, before any quantity', async () => {
    const dialog = await openComplete('Sİ-014');
    expect(
      await within(dialog).findByText(t('fieldWork.agronomy.noRecommendation')),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(t('fieldWork.dose.threshold', { pct: 20 })),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText(t('fieldWork.agronomy.reason'))).toBeInTheDocument();
  });

  test('the header is the farm’s dose limit while the preview has no dose', async () => {
    FARM_SETTINGS.f1!.dosePct = 35;
    const dialog = await openComplete('Sİ-014');
    expect(
      await within(dialog).findByText(t('fieldWork.dose.threshold', { pct: 35 })),
    ).toBeInTheDocument();
  });

  test('a spray linked to its recommendation has no no-recommendation box', async () => {
    const dialog = await openComplete('Sİ-031');
    expect(
      await within(dialog).findByText(t('fieldWork.dose.threshold', { pct: 20 })),
    ).toBeVisible();
    expect(within(dialog).queryByText(t('fieldWork.agronomy.noRecommendation'))).toBeNull();
  });

  test('the completion needs the reason and keeps it on the entry', async () => {
    await openJournal();
    const body = {
      farmId: 'f1',
      actualMilli: 44_000,
      materials: [{ materialId: 'mat-f1-topaz', quantityMilli: 500 }],
      solutionMilli: 1_250_000,
      attendeeIds: [],
      wageStatus: 'PAYABLE' as const,
      assignedById: 'emp-f1-1',
    };
    const refused = await fieldWorkApi
      .complete(byDoc('Sİ-014').id, body)
      .catch((error: unknown) => error);
    expect(isApiError(refused) && refused.status).toBe(422);
    expect(JSON.stringify(isApiError(refused) && refused.details)).toContain('agronomyReason');
    const done = await fieldWorkApi.complete(byDoc('Sİ-014').id, {
      ...body,
      agronomyReason: 'Təcili sirayət',
    });
    expect(done.agronomy).toMatchObject({ kind: 'NO_RECOMMENDATION', reason: 'Təcili sirayət' });
  });

  test('the entry detail names the no-recommendation reason', async () => {
    const user = await openJournal();
    const entry = byDoc('Sİ-014');
    entry.status = 'COMPLETED';
    entry.agronomy = {
      kind: 'NO_RECOMMENDATION',
      recommendationNo: null,
      missing: [],
      extra: [],
      reason: 'Təcili sirayət',
    };
    await user.click(
      within(rowOf('Sİ-014')).getByRole('button', {
        name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-014' }),
      }),
    );
    const detail = await screen.findByRole('dialog', { name: /Sİ-014/ });
    expect(
      await within(detail).findByText(
        t('fieldWork.agronomy.detailNoRecommendation', { reason: 'Təcili sirayət' }),
      ),
    ).toBeInTheDocument();
  });
});

describe('M-13 transfer card (P:6478, P:6501-6505)', () => {
  test('the phone side padding is 22px and the quantity hint keeps the normal line height', async () => {
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
    const { user } = renderApp(MODULE_PATHS.materials);
    const topaz = (await screen.findAllByRole('button', { name: /^Topaz 100 EC/ }))[0]!;
    await user.click(
      within(topaz.parentElement!).getByRole('button', { name: t('materials.stock.transfer') }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: t('materials.transfer.title', { name: 'Topaz 100 EC' }),
    });
    expect(classesOf(dialog)).toContain('max-lg:px-[22px]');
    const quantity = within(dialog).getByPlaceholderText(
      t('materials.transfer.quantityPlaceholder', { unit: 'L' }),
    );
    await waitFor(() =>
      expect(classesOf(quantity.closest('.grid')!)).toContain('[&_p]:leading-[normal]'),
    );
  });
});
