import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n, { type ParseKeys } from 'i18next';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { landApi } from '@/features/land/api/landApi';
import { db } from '@/mocks/db';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

// Group BW, slice BW5 (docs/inventory/drafts/bw5-subicare.md S-1 .. S-18; owner Z-21.1 a «Subicarə qalır», Q471 a: we
// are the sublessee, the fee is our cost, the form is the İcarə form; Q472 b, owner 2026-11-30: on «Subicarə» the field reads «İcarəyə verən», same landowner
// list). The
// kvartal tenure select offers «Subicarə» again; every reader of a lease already treats it as a lease.
const t = i18n.t.bind(i18n);
const BASE_TERMS = { Term: 'Kvartal', term: 'kvartal', Term3: 'Seksiya', term3: 'seksiya' };
const field = (drawer: HTMLElement, key: ParseKeys) =>
  within(drawer).getByLabelText(t(key), { exact: false });

async function clickPrimary(user: UserEvent, drawer: HTMLElement, name: string) {
  const button = within(drawer).getByRole('button', { name });
  await waitFor(() => expect(button).toBeEnabled());
  // The wizard's own 400 ms lock after a step change (P:14786).
  await new Promise((resolve) => setTimeout(resolve, 450));
  await user.click(button);
}
async function openWizard(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.orchards);
  await screen.findByRole('table');
  await view.user.click(screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));
  return { ...view, drawer: await screen.findByRole('dialog') };
}
const nextButton = (drawer: HTMLElement) =>
  within(drawer).getByRole('button', { name: t('land.wizard.next') });
/** A parcel stored as a sublease (the seed has none: «states reachable»). */
function sublease(parcelId: string, leaseEnd = '2031-03-01') {
  db.tenures.set(parcelId, {
    tenure: 'SUBLEASE',
    ownerPartyId: 'pty-l-01',
    leaseFee: 12_000,
    contractAreaM2: 30_000,
    leasePay: 'QUARTERLY',
    contractNo: 'SB-1',
    leaseStart: '2021-03-01',
    leaseEnd,
    updatedAt: '2026-11-19T08:00:00.000Z',
  });
}

test('S-1, S-15: the tenure select offers Mülkiyyət, İcarə, İcarə (pai), Subicarə; Mülkiyyət by default', async () => {
  const { drawer } = await openWizard();
  const select = field(drawer, 'land.wizard.tenure') as HTMLSelectElement;
  expect([...select.options].map((option) => option.text)).toEqual([
    'Mülkiyyət',
    'İcarə',
    'İcarə (pai)',
    'Subicarə',
  ]);
  expect(select).toHaveDisplayValue('Mülkiyyət');
  expect(i18n.getFixedT('en')('land.tenure.types.SUBLEASE')).toBe('Sublease');
});

test('S-2, S-13: «Subicarə» shows «İcarəyə verən» and the lease panel; the schedule is İllik / Rüblük only', async () => {
  const { user, drawer } = await openWizard();
  expect(within(drawer).queryByLabelText(t('land.wizard.owner'), { exact: false })).toBeNull();
  await user.selectOptions(field(drawer, 'land.wizard.tenure'), 'SUBLEASE');
  const owner = field(drawer, 'land.wizard.sublessor') as HTMLSelectElement;
  // Q472 b: the label names the first lessee; İcarə keeps «Torpaq sahibi» (OA1-1, OA1-2).
  expect(within(drawer).getByText('İcarəyə verən')).toBeInTheDocument();
  expect(within(drawer).queryByText('Torpaq sahibi')).toBeNull();
  expect(i18n.getFixedT('en')('land.wizard.sublessor')).toBe('Lessor');
  expect([...owner.options].map((option) => option.text)).toContain(t('land.wizard.ownerNew'));
  expect(within(drawer).getByRole('region', { name: t('land.wizard.leasePanel') })).toBeVisible();
  for (const key of [
    'land.wizard.leaseFee',
    'land.wizard.leaseArea',
    'land.wizard.leaseStart',
    'land.wizard.leaseEnd',
  ] as const) {
    expect(field(drawer, key)).toBeInTheDocument();
  }
  const pay = field(drawer, 'land.wizard.leasePay') as HTMLSelectElement;
  expect([...pay.options].map((option) => option.value)).toEqual(['ANNUAL', 'QUARTERLY']);
  await user.selectOptions(field(drawer, 'land.wizard.tenure'), 'LEASE');
  expect(within(drawer).getByText('Torpaq sahibi')).toBeInTheDocument();
  expect(within(drawer).queryByText('İcarəyə verən')).toBeNull();
});

test('S-3: «Subicarə» with no owner: «Bu sahə məcburidir» only after leaving the field', async () => {
  const { user, drawer } = await openWizard();
  await user.selectOptions(field(drawer, 'land.wizard.tenure'), 'SUBLEASE');
  expect(nextButton(drawer)).toBeDisabled();
  expect(within(drawer).queryByText(t('validation.required'))).toBeNull();
  await user.click(field(drawer, 'land.wizard.sublessor'));
  await user.tab();
  expect(await within(drawer).findByText(t('validation.required'))).toBeInTheDocument();
});

test('S-4, S-5: a fee that is no number and a start after the end block the step as on İcarə', async () => {
  const { user, drawer } = await openWizard();
  await user.selectOptions(field(drawer, 'land.wizard.tenure'), 'SUBLEASE');
  await user.selectOptions(field(drawer, 'land.wizard.sublessor'), 'Quba Bələdiyyəsi');
  await user.type(field(drawer, 'land.wizard.leaseFee'), 'abc');
  await user.type(field(drawer, 'land.wizard.leaseStart'), '2026-05-01');
  await user.type(field(drawer, 'land.wizard.leaseEnd'), '2026-01-01');
  expect(await within(drawer).findByText(t('validation.dateOrder'))).toBeInTheDocument();
  expect(nextButton(drawer)).toBeDisabled();
});

test('S-6, S-7: a created «Subicarə» kvartal: POST with tenure SUBLEASE, detail «Subicarə — {owner}» with its terms', async () => {
  // A new kvartal carries its tenure in the create (`useSaveParcel`); PATCH …/tenure is the edit (S-11, S-12).
  const posts = recordRequests('POST', /\/v1\/parcels$/);
  const parcels = new Set(db.parcels.map((parcel) => parcel.id));
  const { user, drawer } = await openWizard();
  await user.selectOptions(field(drawer, 'land.wizard.tenure'), 'SUBLEASE');
  await user.selectOptions(field(drawer, 'land.wizard.sublessor'), 'Quba Bələdiyyəsi');
  await user.type(field(drawer, 'land.wizard.leaseFee'), '120');
  await user.type(field(drawer, 'land.wizard.leaseArea'), '3');
  await user.selectOptions(field(drawer, 'land.wizard.leasePay'), 'QUARTERLY');
  await user.type(field(drawer, 'land.wizard.leaseStart'), '2026-01-01');
  await user.type(field(drawer, 'land.wizard.leaseEnd'), '2036-01-01');
  await clickPrimary(user, drawer, t('land.wizard.next'));
  await user.type(field(drawer, 'land.wizard.rowCount'), '10');
  await user.type(field(drawer, 'land.wizard.length'), '100');
  await clickPrimary(user, drawer, t('land.wizard.next'));
  await clickPrimary(user, drawer, t('land.wizard.next'));
  await clickPrimary(user, drawer, t('land.wizard.create', BASE_TERMS));
  expect(await screen.findByText('Subicarə — Quba Bələdiyyəsi')).toBeInTheDocument();
  expect(await screen.findByText(/^120 ₼\/ha\/il · illik ≈ 360 ₼/)).toBeInTheDocument();
  expect(posts).toHaveLength(1);
  const created = db.parcels.find((parcel) => !parcels.has(parcel.id))!;
  expect(db.tenures.get(created.id)).toMatchObject({
    tenure: 'SUBLEASE',
    ownerPartyId: 'pty-l-01',
    leaseFee: 12_000,
    contractAreaM2: 30_000,
    leasePay: 'QUARTERLY',
    leaseStart: '2026-01-01',
    leaseEnd: '2036-01-01',
  });
});

test('S-8: a «Subicarə» kvartal near its end shows the expiry notice as İcarə', async () => {
  // Local calendar days, as the notice counts them: a UTC date was one day short before 04:00 in Baku.
  const soon = addDaysIso(todayIso(), 10);
  sublease('f1k1', soon);
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k1'));
  expect(await screen.findByText('Subicarə — Quba Bələdiyyəsi')).toBeInTheDocument();
  expect(await screen.findByText(/^İcarə müqaviləsi 10 günə bitir/)).toBeInTheDocument();
});

test('S-9, S-10: the list badge reads «Subicarə» in the lease colour; the KPI counts it as leased', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const before = await landApi.rollup('f1');
  sublease('f1k1');
  const table = await screen.findByRole('table');
  const badge = within(table).getByText('Subicarə', { selector: '[role="cell"] > span' });
  expect(badge).toHaveClass('bg-info-soft', 'text-info');
  const after = await landApi.rollup('f1');
  // The share is a mock extra now (BR-39, BW8e1): the mock still sends it.
  expect(after.ownedPercent).toBeLessThan(before.ownedPercent!);
});

test('S-11: edit «Subicarə» → «Mülkiyyət»: the owner and the panel go, the stored tenure is OWNED', async () => {
  sublease('f1k1');
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.parcel('f1k1'));
  await user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
  const drawer = await screen.findByRole('dialog');
  expect(field(drawer, 'land.wizard.tenure')).toHaveDisplayValue('Subicarə');
  await user.selectOptions(field(drawer, 'land.wizard.tenure'), 'OWNED');
  expect(within(drawer).queryByLabelText(t('land.wizard.owner'), { exact: false })).toBeNull();
  await clickPrimary(user, drawer, t('land.wizard.next'));
  await clickPrimary(user, drawer, t('land.wizard.next'));
  await clickPrimary(user, drawer, t('land.wizard.next'));
  await clickPrimary(user, drawer, t('common.actions.save'));
  await waitFor(() => expect(db.tenures.has('f1k1')).toBe(false));
});

test('S-12: edit an İcarə kvartal to «Subicarə»: the lease values stay, the tenure is SUBLEASE', async () => {
  const lease = db.tenures.get('f1k2')!;
  expect(lease.tenure).toBe('LEASE');
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.parcel('f1k2'));
  await user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
  const drawer = await screen.findByRole('dialog');
  await user.selectOptions(field(drawer, 'land.wizard.tenure'), 'SUBLEASE');
  await clickPrimary(user, drawer, t('land.wizard.next'));
  await clickPrimary(user, drawer, t('land.wizard.next'));
  await clickPrimary(user, drawer, t('land.wizard.next'));
  await clickPrimary(user, drawer, t('common.actions.save'));
  await waitFor(() => expect(db.tenures.get('f1k2')?.tenure).toBe('SUBLEASE'));
  expect(db.tenures.get('f1k2')).toMatchObject({
    ownerPartyId: lease.ownerPartyId,
    leaseFee: lease.leaseFee,
    leasePay: lease.leasePay,
    leaseStart: lease.leaseStart,
    leaseEnd: lease.leaseEnd,
  });
});

test('S-16: muhasib@ reads a «Subicarə» kvartal with its terms and has no edit', async () => {
  sublease('f1k1');
  signInAs('muhasib@shoomla.az');
  renderApp(ROUTES.parcel('f1k1'));
  expect(await screen.findByText('Subicarə — Quba Bələdiyyəsi')).toBeInTheDocument();
  expect(await screen.findByText(/^120 ₼\/ha\/il/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: t('land.detail.edit') })).toBeNull();
});
