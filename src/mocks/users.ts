import { USERS } from './fixtures';

/**
 * What the backend keeps on an account besides the session shape (3.02-users.md `users`, `user_farm_scopes`; R-53
 * `kassa_permissions`; Z-20 `users.period_lock_delegate`), keyed by user id. Mock only: the organisation is a plain id (the repo's
 * demo orchards f1 / f2 are one organisation; «Test Bağı» and the season orchards are their own).
 */
export type AccountMeta = {
  orgId: string;
  active: boolean;
  /** `password_hash IS NULL`: the invite is not accepted yet («dəvət gözləyir», 3.02-users.md:102). */
  invitePending: boolean;
  /** Failed-login lockout (5 / 15 min, 3.01); «kilidli» while it is in the future. */
  lockedUntil: string | null;
  /** The İşçilər person this login is (AN-262, owner Q326 a: the backend links them, not a name match). */
  employeeId: string | null;
  /** The prototype's «Qeyd (istəyə bağlı)» (P:16343); not a backend field (AN-261). */
  note: string | null;
  /** Z-20: the Sahib let this person move the period lock forward (openapi `periodLockDelegate`). */
  periodLockDelegate: boolean;
  /** Set through a password link (BW6); absent = the shared demo password (`MOCK_PASSWORD`). */
  password?: string;
  /** Per orchard id: may pay out / take in (R-53); the Sahib role is always allowed and has no rows. */
  cash: Record<string, { out: boolean; in: boolean }>;
  /** openapi `UserResponseDTO.inviteSentAt`: the last invite mail (the resend interval counts from it). */
  inviteSentAt: string | null;
  /** openapi `UserResponseDTO.lastLoginAt`: written at each sign-in (3.02-users.md:39 «yalnız `auth` yazır»). */
  lastLoginAt: string | null;
  /** The list is newest first (BE user.repo `created_at DESC`). */
  createdAt: string;
  updatedAt: string;
};

const SEEDED = '2026-10-01T08:00:00.000Z';
const account = (orgId: string, extra: Partial<AccountMeta> = {}): AccountMeta => ({
  orgId,
  active: true,
  invitePending: false,
  lockedUntil: null,
  employeeId: null,
  note: null,
  periodLockDelegate: false,
  cash: {},
  inviteSentAt: null,
  lastLoginAt: null,
  createdAt: SEEDED,
  updatedAt: SEEDED,
  ...extra,
});

/** The seed in creation order: each account one hour after the one before it, all before `SEEDED`. */
const inSeedOrder = (accounts: Record<string, AccountMeta>) =>
  Object.fromEntries(
    Object.entries(accounts).map(([id, meta], index) => [
      id,
      {
        ...meta,
        createdAt: new Date(
          Date.parse('2026-09-01T08:00:00.000Z') + index * 3_600_000,
        ).toISOString(),
      },
    ]),
  );

// (mock, S3 RS3a seed S-1 / S-2) The accountant pays and takes money on Quba; the brigadier's login (linked to the
// staff person emp-f1-1, a 63-letter note for the cut) pays on Quba and is locked out for ten minutes.
const seedAccounts = (): Record<string, AccountMeta> =>
  inSeedOrder({
    'u-owner': account('org-main', { lastLoginAt: '2026-11-30T07:40:00.000Z' }),
    'u-acc': account('org-main', {
      cash: { f1: { out: true, in: true } },
      lastLoginAt: '2026-11-28T16:05:00.000Z',
    }),
    'u-man': account('org-main'),
    'u-agr': account('org-main'),
    'u-op': account('org-main'),
    'u-view': account('org-main'),
    'u-elsen': account('org-main', {
      employeeId: 'emp-f1-1',
      note: 'Briqadir; kassadan nağd verir, axşam hesabatını Sahibə göndərir',
      lockedUntil: new Date(Date.now() + 10 * 60_000).toISOString(),
      cash: { f1: { out: true, in: false } },
    }),
    'u-sebuhi': account('org-main', { active: false }),
    'u-aysel': account('org-main', { invitePending: true, inviteSentAt: SEEDED }),
    'u-new': account('org-test'),
    'u-org-empty': account('org-test'),
    'u-season': account('org-season'),
    'u-season-view': account('org-season'),
    'u-org': account('org-season'),
  });

export const ACCOUNTS: Record<string, AccountMeta> = seedAccounts();

/**
 * The invite and reset links of the mails (`/parol-teyin-et?token=`, BW6): token -> account and expiry (3.01-auth.md:32:
 * reset 1 hour, invite 72 hours; a use cancels every link of the user). Seeded for the live run and the tests.
 */
const seedPasswordLinks = () => {
  const hours = (count: number) => new Date(Date.now() + count * 3_600_000).toISOString();
  return new Map([
    ['demo-invite-aysel', { userId: 'u-aysel', expiresAt: hours(72) }],
    ['demo-reset-sahib', { userId: 'u-owner', expiresAt: hours(1) }],
    ['demo-expired', { userId: 'u-man', expiresAt: hours(-1) }],
  ]);
};

export const PASSWORD_LINKS = seedPasswordLinks();

/** Back to the seed (mock reset). */
export function resetAccounts() {
  for (const id of Object.keys(ACCOUNTS)) Reflect.deleteProperty(ACCOUNTS, id);
  Object.assign(ACCOUNTS, seedAccounts());
  PASSWORD_LINKS.clear();
  for (const [token, link] of seedPasswordLinks()) PASSWORD_LINKS.set(token, link);
}

/** The record of an account the handlers already found (every seeded or created user has one). */
export function metaOf(userId: string) {
  const meta = ACCOUNTS[userId];
  if (!meta) throw new Error(`mock: no account record for ${userId}`);
  return meta;
}

/** The accounts of the same organisation, in the seed / creation order. */
export const orgUsers = (userId: string) => {
  const orgId = ACCOUNTS[userId]?.orgId;
  return USERS.filter((user) => ACCOUNTS[user.id]?.orgId === orgId);
};

/**
 * The system users a farm's cash list offers (openapi `GET /v1/users/cash-persons`, OQ2 §49 Y5, BE P `_persOptsFor`):
 * every active owner of the organisation, and every active user on the farm with the owner's grant for the direction
 * («Pul verir» OUT, «Pul qəbul edir» IN); by name.
 */
export function cashUsersOf(callerId: string, farmId: string, direction: 'OUT' | 'IN') {
  return orgUsers(callerId)
    .filter((user) => {
      const meta = metaOf(user.id);
      if (!meta.active) return false;
      if (user.role === 'OWNER') return true;
      const onFarm = user.farmIds.length === 0 || user.farmIds.includes(farmId);
      const grant = meta.cash[farmId];
      return onFarm && (direction === 'OUT' ? grant?.out : grant?.in) === true;
    })
    .map((user) => ({ id: user.id, name: user.name }))
    .toSorted((a, b) => a.name.localeCompare(b.name, 'az'));
}
