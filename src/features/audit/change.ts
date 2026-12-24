import type { TFunction } from 'i18next';
import { MODULES } from '@/shared/config/routes';
import type { AuditEntry, AuditField } from './schemas';
import { fieldWord, formText, nameOf, plainText, valueText, type Farms } from './value';

// «Köhnə → Yeni» (P:2881, map §5, §11): the backend sends the change raw (`diff[{field, old, new}]`, `docNo`, `reason`).
// The table line, the audit file and the detail name what the app can, the rest as sent (owner Q681 a; names behind
// ids BR-122, forms BR-125; LG2-20, LG4-17 .. LG4-23, gate LG G-1).

type Fields = readonly AuditField[];

/** Whether a template name («batch:{batch}», «{holder}.{module}») makes the field; a part with `values` is one of them. */
function isMadeBy({ field: template, keys }: AuditField, field: string) {
  const names = [...template.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? '');
  if (names.length === 0) return false;
  const pattern = template.replaceAll('.', '\\.').replaceAll(/\{\w+\}/g, '(.+)');
  const parts = new RegExp(`^${pattern}$`).exec(field)?.slice(1);
  return (
    parts?.every((part, at) => keys?.[names[at] ?? '']?.values?.includes(part) !== false) === true
  );
}

/** The catalogue entry of a row's field: its module, else the part before «:» (`finance:expense` → `finance`). */
function entryOf(row: AuditEntry, field: string, fields: Fields) {
  for (const module of new Set([row.sourceModule, row.sourceModule.split(':')[0]])) {
    const own = fields.filter((item) => item.module === module);
    const entry =
      own.find((item) => item.field === field) ?? own.find((item) => isMadeBy(item, field));
    if (entry) return entry;
  }
  return undefined;
}

/**
 * A per-user rights row (BR-185 «Journal», gate UPR2 G-1) words its cells as the role editor does: `<module>` the
 * menu's word, `<module>.<key>` «{module} · {switch}», a level «Görmür / Baxır / Tam»; a switch the journal's «verildi /
 * alındı» (P:9605, P:9613). null: not a cell (the name and the farm parts).
 */
function rightsWords(field: string, t: TFunction) {
  const [module = '', key] = field.split('.');
  const nav: Partial<Record<string, string>> = t('shell.nav', { returnObjects: true });
  const word = (MODULES as readonly string[]).includes(module) ? nav[module] : undefined;
  if (word === undefined) return null;
  const switches: Partial<Record<string, string>> = t('registry.roles.toggles', {
    returnObjects: true,
  });
  const levels: Partial<Record<string, string>> = t('registry.roles.options', {
    returnObjects: true,
  });
  return {
    label: key ? `${word} · ${switches[key] ?? key}` : word,
    value: (raw: unknown) =>
      typeof raw === 'boolean'
        ? switchWord(raw, t)
        : ((typeof raw === 'string' ? levels[raw] : undefined) ?? valueText(raw)),
  };
}

/**
 * A field name made at run time: a stock batch «Partiya {name}», a role's cell «{role} · {menu word | switch}» with the
 * level and switch words. null: a plain name.
 */
function madeWords(row: AuditEntry, field: string, t: TFunction, farms: Farms) {
  const name = (id: string) => nameOf(id, undefined, { names: row.names, farms, t });
  if (field.startsWith('batch:')) {
    const id = field.slice('batch:'.length);
    return { label: `${fieldWord('batch', t)} ${name(id) ?? id}`, value: null };
  }
  const [holder = '', cell] = field.split('.');
  if (cell === undefined) return null;
  const switches: Partial<Record<string, string>> = t('registry.roles.toggles', {
    returnObjects: true,
  });
  const word = rightsWords(cell, t);
  const role = name(holder) ?? t(`shell.roles.${holder}`, { defaultValue: holder });
  return {
    label: `${role} · ${word?.label ?? switches[cell] ?? cell}`,
    value: word?.value ?? ((raw: unknown) => switchWord(raw, t)),
  };
}
const switchWord = (raw: unknown, t: TFunction) =>
  typeof raw === 'boolean' ? t(raw ? 'audit.switch.on' : 'audit.switch.off') : valueText(raw);

/** A row's field label and value words: a rights row's cells by `rightsWords`, the rest by the field catalogue. */
function wordsOf(row: AuditEntry, t: TFunction, farms: Farms, fields: Fields) {
  const context = { names: row.names, farms, t };
  const rights = (field: string) =>
    row.operation.startsWith('user_permissions_')
      ? rightsWords(field, t)
      : madeWords(row, field, t, farms);
  return {
    label: (field: string) => rights(field)?.label ?? fieldWord(field, t),
    value: (field: string, raw: unknown) => {
      const entry = entryOf(row, field, fields);
      return (
        rights(field)?.value?.(raw) ??
        (entry ? formText(entry, field, raw, context) : plainText(field, raw, context))
      );
    },
  };
}

/** A part whose value did not change names the record (a rights row's user and farm): shown without an arrow. */
const unchanged = (part: AuditEntry['diff'][number]) =>
  part.old != null && JSON.stringify(part.old) === JSON.stringify(part.new);

/**
 * `docNo` first, then the change: a create (every `old` empty) as «— → Field: new · …», else «Field: old → new» joined
 * « · », an export's own row as «— → {file} ({n} sətir)» (P:14284); the `reason` last, except on a refusal (its English
 * reason gives way to the errorCode text, LG4-24); «—» when nothing is left (P:10145).
 */
export function changeLine(row: AuditEntry, t: TFunction, farms: Farms, fields: Fields = []) {
  // A part with both sides empty says nothing: left out, as the detail does (gate LG R2-4).
  const diff = row.diff.filter((part) => part.old != null || part.new != null);
  const created = diff.length > 0 && diff.every((part) => part.old == null);
  const { label, value } = wordsOf(row, t, farms, fields);
  const file = diff.find((part) => part.field === 'fileName')?.new;
  const count = diff.find((part) => part.field === 'rowCount')?.new;
  const changes =
    created && diff.length === 2 && file != null && count != null
      ? [`— → ${t('audit.exportedFile', { file: valueText(file), count: valueText(count) })}`]
      : created
        ? [
            `— → ${diff.map((part) => `${label(part.field)}: ${value(part.field, part.new)}`).join(' · ')}`,
          ]
        : diff.map((part) =>
            unchanged(part)
              ? `${label(part.field)}: ${value(part.field, part.new)}`
              : `${label(part.field)}: ${value(part.field, part.old)} → ${value(part.field, part.new)}`,
          );
  const reason = row.errorCode === null ? row.reason : null;
  const parts = [row.docNo, ...changes, reason].filter((part) => part !== null && part !== '');
  return parts.length ? parts.join(' · ') : '—';
}

export type DetailPart = { key: string; value: string };

/**
 * «Dəyişiklik — təfərrüat» (P:10145-10168, map §7): `docNo` first as «Sənəd» (a refusal's text per `errorCode` in its
 * place, LG4-24), then one part per diff field (a create its new value, else «old → new»; both empty: none), the
 * `reason` as «Səbəb» (not a refusal's English one), the `rule` as «Qayda». Values the app can name are named (owner Q681
 * a) by the catalogue (`value.ts`); a row older than the kept names says that its names are read now (BR-122).
 */
export function detailParts(
  row: AuditEntry,
  t: TFunction,
  farms: Farms,
  fields: Fields = [],
): DetailPart[] {
  const { label, value } = wordsOf(row, t, farms, fields);
  const changes = row.diff
    .filter((part) => part.old != null || part.new != null)
    .map((part) => ({
      key: label(part.field),
      value:
        part.old == null || unchanged(part)
          ? value(part.field, part.new)
          : `${value(part.field, part.old)} → ${value(part.field, part.new)}`,
    }));
  const refusal =
    row.errorCode === null
      ? null
      : t(`audit.refusals.${row.errorCode}`, { defaultValue: row.errorCode });
  return [
    ...(row.docNo ? [{ key: t('audit.detail.doc'), value: row.docNo }] : []),
    ...(refusal ? [{ key: t('audit.detail.doc'), value: refusal }] : []),
    ...changes,
    ...(row.reason && row.errorCode === null
      ? [{ key: t('audit.detail.reason'), value: row.reason }]
      : []),
    ...(row.rule ? [{ key: t('audit.detail.rule'), value: row.rule }] : []),
    ...(row.namesApproximate && Object.keys(row.names).length > 0
      ? [{ key: t('audit.detail.names'), value: t('audit.detail.namesApproximate') }]
      : []),
  ];
}
