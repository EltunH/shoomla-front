import type { AuditEntry } from './schemas';

// «Köhnə → Yeni» (P:2881, map §5, §11): the backend sends the change raw (`diff[{field, old, new}]`, `docNo`, `reason`);
// the app writes it on one line. Field words, units and names behind ids are LG4 (LG4-21 .. LG4-23); until then a value
// is shown as sent (owner Q681 a; names behind ids AN-350).

/** A raw value as text: none «—», a text or number as is, anything else as JSON. */
const valueText = (value: unknown) =>
  value === null || value === undefined
    ? '—'
    : typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
      ? String(value)
      : JSON.stringify(value);

/**
 * `docNo` first, then the change: a create (every `old` empty) as «— → field: new · …», else «field: old → new» joined
 * « · »; the `reason` last, except on a refusal (its English reason gives way to the errorCode text, LG4-24); «—» when
 * nothing is left (P:10145).
 */
export function changeLine(row: AuditEntry) {
  const created = row.diff.length > 0 && row.diff.every((part) => part.old === null);
  const changes = created
    ? [`— → ${row.diff.map((part) => `${part.field}: ${valueText(part.new)}`).join(' · ')}`]
    : row.diff.map((part) => `${part.field}: ${valueText(part.old)} → ${valueText(part.new)}`);
  const reason = row.errorCode === null ? row.reason : null;
  const parts = [row.docNo, ...changes, reason].filter((part) => part !== null && part !== '');
  return parts.length ? parts.join(' · ') : '—';
}
