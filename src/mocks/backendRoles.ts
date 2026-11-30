import type { Role } from '@/features/auth';
import { BACKEND_ME_CELLS } from './backendMe';

// FX3a: today's backend role matrix (main cdf4568), organisation-wide, as `GET /v1/roles` and the two
// `…/permissions` PUTs answer it. Ported from `auth/models/rbac/grant-rules.ts:61-118` (the rules),
// `effective-permissions.ts:18-113` (the levels' actions and the gates), `users/utils/role.converter.ts:10-55` (the row)
// and `users/services/role.service.ts:252-388` (the checks and the cut cells). The code defaults are BACKEND_ME_CELLS
// (FX1: `effectivePermissions` of each role, which the six defaults pass unchanged). Mock only.

export type BackendLevel = 'NONE' | 'VIEW' | 'FULL';
type Grant = 'OWNER_ONLY' | 'FIXED' | 'GRANTABLE';
type Money = 'KEY' | 'GATED' | 'FREE_READ' | 'FREE';
type Rule = { kind: Grant; levels: readonly BackendLevel[]; money: Money; parent: string | null };
type Gate = 'PARENT' | 'MONEY';

const N = 'NONE';
const V = 'VIEW';
const F = 'FULL';
const ownerOnly: Rule = { kind: 'OWNER_ONLY', levels: [], money: 'FREE', parent: null };
const grant = (
  levels: readonly BackendLevel[],
  money: Money,
  parent: string | null = null,
): Rule => ({
  kind: 'GRANTABLE',
  levels,
  money,
  parent,
});

const RULES: Record<string, Rule> = {
  'registry:users': ownerOnly,
  'settings:period-lock': ownerOnly,
  'settings:initial-investment': ownerOnly,
  'settings:salary-start': ownerOnly,
  'settings:pay-schedules': ownerOnly,
  'finance:seasons': ownerOnly,
  'finance:shipments': ownerOnly,
  'finance:cash-permissions': ownerOnly,
  'field-work:attendance-approval': ownerOnly,
  'field-work:phi-resolution': ownerOnly,
  'settings:farm': { kind: 'FIXED', levels: [], money: 'FREE', parent: null },
  finance: grant([N, V, F], 'KEY'),
  dashboard: grant([N, V], 'GATED'),
  machinery: grant([N, V, F], 'GATED'),
  audit: grant([N, V], 'GATED'),
  'registry:parties': grant([N, V, F], 'GATED'),
  'registry:fin-categories': grant([N, V, F], 'GATED'),
  'finance:wage-payments': grant([N, F], 'GATED', 'finance'),
  'finance:salaries': grant([N, F], 'GATED', 'finance'),
  'finance:salary-amounts': grant([N, F], 'GATED', 'finance'),
  land: grant([N, V, F], 'FREE_READ'),
  plantings: grant([N, V, F], 'FREE_READ'),
  materials: grant([N, V, F], 'FREE_READ'),
  registry: grant([N, V, F], 'FREE_READ'),
  'registry:employees': grant([N, V, F], 'FREE_READ'),
  'registry:worker-categories': grant([N, V, F], 'FREE_READ'),
  'registry:task-types': grant([N, V, F], 'FREE_READ'),
  'registry:units': grant([N, V, F], 'FREE_READ'),
  'registry:varieties': grant([N, V, F], 'FREE_READ'),
  'registry:products': grant([N, V, F], 'FREE_READ'),
  'registry:loss-reasons': grant([N, V, F], 'FREE_READ'),
  'registry:materials': grant([N, V, F], 'FREE_READ'),
  'field-work': grant([N, V, F], 'FREE'),
  irrigation: grant([N, V, F], 'FREE', 'field-work'),
  'registry:lakes': grant([N, V, F], 'FREE'),
  'field-work:attendance-days': grant([N, V, F], 'FREE', 'field-work'),
  agronomy: grant([N, V, F], 'FREE'),
  'agronomy:execution': grant([N, F], 'FREE', 'agronomy'),
  'field-work:wage-rates': grant([N, F], 'FREE', 'field-work'),
  'field-work:attendance': grant([N, V], 'FREE', 'field-work'),
  alerts: grant([N, V], 'FREE'),
  'land:parcel-list': grant([N, V], 'FREE'),
  'machinery:machine-list': grant([N, V], 'FREE'),
  'machinery:fuel-tank-list': grant([N, V], 'FREE'),
};

/** A subject's rule; every subject has one (a total Record in the backend), an unknown one is never granted. */
const ruleOf = (subject: string) => RULES[subject] ?? ownerOnly;

/** `PERMISSION_SUBJECTS` in its order (the order BACKEND_ME_CELLS was printed in). */
export const SUBJECTS = BACKEND_ME_CELLS.OWNER.map((cell) => cell.subject);
const NAV = SUBJECTS.filter((subject) => !subject.includes(':'));
const READ_EXPORT = ['read', 'export'];

const defaultOf = (role: Role, subject: string) =>
  BACKEND_ME_CELLS[role].find((cell) => cell.subject === subject)?.actions ?? [];

/** The actions a level stands for: FULL the owner's cell, VIEW its read and export, NONE nothing. */
function actionsOf(subject: string, level: BackendLevel) {
  const owner = defaultOf('OWNER', subject);
  if (level === F) return owner;
  return level === V ? owner.filter((action) => READ_EXPORT.includes(action)) : [];
}

type Cell = { actions: string[]; overridden: boolean; gatedBy: Gate | null };

/** The row the guard enforces: the code default, the overrides that apply, then the parent and money gates. */
function resolve(role: Role, overrides: ReadonlyMap<string, BackendLevel>) {
  const set = new Map<string, string[]>();
  if (role !== 'OWNER')
    for (const [subject, level] of overrides) {
      const rule = RULES[subject];
      if (rule?.kind === 'GRANTABLE' && rule.levels.includes(level))
        set.set(subject, actionsOf(subject, level));
    }
  const done = new Map<string, Cell>();
  const reads = (subject: string) => cellOf(subject).actions.includes('read');
  function cellOf(subject: string): Cell {
    const known = done.get(subject);
    if (known) return known;
    const rule = ruleOf(subject);
    const actions = set.get(subject) ?? defaultOf(role, subject);
    const cell = (cut: string[], gatedBy: Gate | null) => ({
      actions: cut,
      overridden: set.has(subject),
      gatedBy,
    });
    let result: Cell;
    if (role === 'OWNER' || rule.kind !== 'GRANTABLE')
      result = cell(defaultOf(role, subject), null);
    else if (rule.parent !== null && actions.length > 0 && !reads(rule.parent))
      result = cell([], 'PARENT');
    else if (rule.money === 'GATED' && actions.length > 0 && !reads('finance'))
      result = cell([], 'MONEY');
    else if (
      rule.money === 'FREE_READ' &&
      actions.some((action) => !READ_EXPORT.includes(action)) &&
      !reads('finance')
    )
      result = cell(
        actions.filter((action) => READ_EXPORT.includes(action)),
        'MONEY',
      );
    else result = cell(actions, null);
    done.set(subject, result);
    return result;
  }
  return new Map(SUBJECTS.map((subject) => [subject, cellOf(subject)]));
}

const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((action) => b.includes(action));

/** The level the actions are, FULL first; null when none of the three. */
const levelOf = (subject: string, actions: readonly string[]) =>
  ([F, V, N] as const).find((level) => same(actionsOf(subject, level), actions)) ?? null;

/** `RoleResponseDTO`: a role's row, or a created role's over its base role. */
export function backendRow(
  role: Role,
  overrides: ReadonlyMap<string, BackendLevel>,
  customRole: { id: string; name: string; updatedAt: string } | null = null,
) {
  const resolved = resolve(role, overrides);
  return {
    role,
    customRole,
    permissions: SUBJECTS.map((subject) => {
      const rule = ruleOf(subject);
      const cell = resolved.get(subject) ?? { actions: [], overridden: false, gatedBy: null };
      const prefix = subject.split(':')[0] ?? subject;
      return {
        subject,
        module: NAV.includes(prefix) ? prefix : null,
        actions: [...cell.actions],
        defaultActions: [...defaultOf(role, subject)],
        level: levelOf(subject, cell.actions),
        overridden: cell.overridden,
        levels: role === 'OWNER' ? [] : [...rule.levels],
        grant: rule.kind,
        gatedBy: cell.gatedBy,
        provisional: false,
      };
    }),
  };
}

export type CellWrite = { subject: string; level: BackendLevel | null };
export type Refusal = { status: 422; rule?: string; details: Record<string, unknown> };

/**
 * The checks and the write of `PUT …/permissions` over the stored overrides (role.service.ts:252-388): 4.3-grant for the
 * owner, a cell not GRANTABLE or a level its rule does not allow; a subject twice; 4.3-money / 4.3-parent for a cell
 * other than NONE the new row cuts; then the stored cells the row cuts are made what it enforces. Answers the new
 * overrides, or the refusal.
 */
export function writeCells(
  role: Role,
  stored: ReadonlyMap<string, BackendLevel>,
  cells: readonly CellWrite[],
): Map<string, BackendLevel> | Refusal {
  if (role === 'OWNER') return { status: 422, rule: '4.3-grant', details: { field: 'role' } };
  const seen = new Set<string>();
  for (const cell of cells) {
    if (seen.has(cell.subject))
      return { status: 422, details: { field: 'cells', subject: cell.subject } };
    seen.add(cell.subject);
    const rule = RULES[cell.subject];
    if (rule?.kind !== 'GRANTABLE' || (cell.level !== null && !rule.levels.includes(cell.level)))
      return { status: 422, rule: '4.3-grant', details: { field: 'cells', subject: cell.subject } };
  }
  const after = new Map(stored);
  for (const cell of cells)
    if (cell.level === null) after.delete(cell.subject);
    else after.set(cell.subject, cell.level);
  const next = resolve(role, after);
  for (const cell of cells) {
    const gate = next.get(cell.subject)?.gatedBy ?? null;
    if (cell.level !== N && gate !== null)
      return {
        status: 422,
        rule: gate === 'MONEY' ? '4.3-money' : '4.3-parent',
        details: {
          field: 'cells',
          subject: cell.subject,
          needs: gate === 'MONEY' ? 'finance' : ruleOf(cell.subject).parent,
        },
      };
  }
  // dropCut (role.service.ts:366-388): a stored cell the row cuts is rewritten, until none is.
  for (let moved = true; moved;) {
    moved = false;
    const row = resolve(role, after);
    for (const [subject, level] of [...after]) {
      const cell = row.get(subject);
      if (!cell?.overridden || cell.gatedBy === null) continue;
      if (cell.actions.length > 0) after.set(subject, V);
      else if (
        defaultOf(role, subject).every((action) => actionsOf(subject, level).includes(action))
      )
        after.delete(subject);
      else after.set(subject, N);
      moved = true;
    }
  }
  return after;
}
