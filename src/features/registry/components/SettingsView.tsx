import { Bell, Sprout, Trees, Wallet, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { isArchived, useCurrentUser } from '@/features/auth';
import {
  termVars,
  type FarmSettingsFull,
  type FarmSettingsPatch,
  useAccess,
  useFarmSettingsFullQuery,
  useSelectedFarm,
  useTerm,
  useUpdateFarmSettingsMutation,
} from '@/features/farm-scope';
import { formatMetres } from '@/shared/lib/format';
import { Callout, Card, ComingSoon, ErrorState, ListSkeleton, PageHeader } from '@/shared/ui';
import { canWriteSettings } from '../permissions';
import { RegistrySectionSelect } from './RegistrySectionSelect';
import { SalaryStartRow } from './SalaryStartRow';
import {
  OptionSetting,
  SettingHint,
  SettingRow,
  SettingText,
  TermSetting,
  TypedSetting,
  type Parsed,
} from './SettingControls';

/**
 * Whole number in [min, max]; blank is the `required` error: the backend has no reset to the default (owner Q516 a,
 * AN-290).
 */
const wholeIn =
  (min: number, max: number, error: string, required: string) =>
  (typed: string): Parsed<number> => {
    const text = typed.trim();
    if (!text) return { error: required };
    const value = Number(text);
    return /^\d+$/.test(text) && value >= min && value <= max ? { value } : { error };
  };
/** A decimal with a comma or a dot, at most `digits` decimals, in (min, max]; blank is the `required` error. */
const decimalIn =
  (digits: number, isValid: (value: number) => boolean, error: string, required: string) =>
  (typed: string): Parsed<number> => {
    const text = typed.trim().replace(',', '.');
    if (!text) return { error: required };
    const value = Number(text);
    return new RegExp(`^\\d+(\\.\\d{1,${digits}})?$`).test(text) && isValid(value)
      ? { value }
      : { error };
  };

const WINDOWS = [1, 7, 30, 0] as const;
type RowKey =
  | 'startPoint'
  | 'rowSpacing'
  | 'level2'
  | 'level3'
  | 'dose'
  | 'norm'
  | 'lease'
  | 'tara'
  | 'fuel'
  | 'lot'
  | 'window'
  | 'payPeriod'
  | 'payDay';

const PAY_PERIODS = ['WEEKLY', 'BIWEEKLY', 'MONTHLY'] as const;
// Monday first, Sunday (0) last (P:10015).
const PAY_DAYS = [1, 2, 3, 4, 5, 6, 0] as const;

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    // Section card P:2781-2784: head padding 13px 20px, bottom border #f1f5f9, gap 9, icon 16 #16a34a, title 14 / 700.
    <Card>
      <div className="flex items-center gap-[9px] border-b border-divider px-5 py-[13px]">
        <Icon aria-hidden className="size-4 text-brand-600" />
        <h2 className="text-[14px] font-bold text-ink">{title}</h2>
      </div>
      {children}
    </Card>
  );
}

/**
 * Reyestr › «Tənzimləmələr» (P:2750-2826, P:9959-10024; S3 RS4a): one column of section cards, no list, no search, no
 * primary (live L-1). Every setting is the selected orchard's (owner §30, 3.16-cross-cutting.md:43); «Bütün bağlar»
 * is view only, each row asks for an orchard (owner Q336 a). By default only the Sahib writes; every other reader sees
 * the values as text under a settings-only note (Q340 b, BW4 Q468 a); every value, default and the readers' figures
 * come from the backend.
 */
export function SettingsView() {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const { farm, farmId } = useSelectedFarm();
  const query = useFarmSettingsFullQuery(farmId);
  const access = useAccess();
  const canWrite = canWriteSettings(access);
  /** An archived farm takes no settings write (owner decision 6a); the shell's farm notice says so (FX3b, BG2 G-8). */
  const archived = isArchived(access);

  return (
    <>
      <PageHeader
        title={t('registry.system.tabs.config')}
        subtitle={t('registry.settings.subtitle')}
      />
      <RegistrySectionSelect segment="config" />
      {/* The shell's view-only banner frame (P:286, shown on this tab too: P:16791; gate NT G-1); its own text names the
          settings-only rule (Q468 a). */}
      {!canWrite && !archived && (
        <Callout tone="readOnly">{t('registry.settings.readOnly')}</Callout>
      )}
      {farmId === null ? (
        <SettingsSections data={null} canWrite={false} isOwner={false} />
      ) : query.isPending ? (
        <ListSkeleton />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <SettingsSections
          data={query.data}
          farmId={farmId}
          farmName={farm?.name ?? ''}
          canWrite={canWrite}
          isOwner={role === 'OWNER'}
          archived={archived}
        />
      )}
    </>
  );
}

function SettingsSections({
  data,
  farmId = null,
  farmName = '',
  canWrite,
  isOwner,
  archived = false,
}: {
  /** null = «Bütün bağlar». */
  data: FarmSettingsFull | null;
  farmId?: string | null;
  farmName?: string;
  canWrite: boolean;
  /** The salary start month is the Sahib's only (Regression Checklist.md:455). */
  isOwner: boolean;
  /** The farm is archived: no salary start either (BE 422 F09-1, owner decision 6a; BG1b G-41). */
  archived?: boolean;
}) {
  const { t } = useTranslation();
  const terms = useTerm(farmId ?? undefined);
  const vars = termVars(terms);
  const mutation = useUpdateFarmSettingsMutation();
  const row = (key: RowKey) => ({
    label: t(`registry.settings.rows.${key}.label`, vars),
    description: t(`registry.settings.rows.${key}.description`, vars),
  });
  const save = (patch: FarmSettingsPatch) =>
    data && farmId
      ? mutation.mutateAsync({ farmId, updatedAt: data.updatedAt, patch })
      : Promise.resolve();
  const allFarms = <SettingText>{t('registry.settings.allFarms')}</SettingText>;
  /** The defaults of the placeholders: a mock extra (AN-269), none on the backend's answer. */
  const defaults = data?.defaults ?? undefined;
  const shown = (value: number | undefined, format: (value: number) => string = String) =>
    value === undefined ? undefined : format(value);
  const notStored = (
    // AN-269, BR-07: a setting the backend does not store yet shows «—» (owner Q494 a)
    <ComingSoon>
      <SettingText>—</SettingText>
    </ComingSoon>
  );

  /** A typed row: the input for a writer, its text for a reader, the orchard prompt in «Bütün bağlar». */
  const typed = <K extends keyof FarmSettingsPatch & keyof FarmSettingsFull>(
    key: RowKey,
    field: K,
    format: (value: NonNullable<FarmSettingsFull[K]>) => string,
    parse: (typed: string) => Parsed<NonNullable<FarmSettingsPatch[K]>>,
    {
      placeholder,
      disabled = false,
    }: { placeholder?: string | undefined; disabled?: boolean } = {},
  ) => {
    const { label, description } = row(key);
    const stored = data?.[field];
    const value = stored as NonNullable<FarmSettingsFull[K]>;
    let control: ReactNode = allFarms;
    if (data && stored == null) {
      control = notStored;
    } else if (data) {
      control = canWrite ? (
        <TypedSetting
          label={label}
          text={format(value)}
          placeholder={placeholder}
          disabled={disabled}
          parse={parse}
          isUnchanged={(next) => next === value}
          onSave={(next) => save({ [field]: next })}
        />
      ) : (
        <SettingText>{format(value) || '—'}</SettingText>
      );
    }
    return (
      <SettingRow key={key} label={label} description={description}>
        {control}
      </SettingRow>
    );
  };

  const termRow = (
    key: 'level2' | 'level3',
    field: 'terminologyL2' | 'terminologyL3',
    base: string,
  ) => {
    const { label, description } = row(key);
    const name = data?.[field]?.trim() || base;
    return (
      <SettingRow label={label} description={description}>
        {!data ? (
          allFarms
        ) : canWrite ? (
          <TermSetting
            label={label}
            base={base}
            alt={t(`registry.settings.rows.${key}.alt`)}
            stored={data[field] ?? null}
            onSave={(next) => save({ [field]: next })}
          />
        ) : (
          <>
            <SettingText>{name}</SettingText>
            <SettingHint>{t('registry.settings.defaultHint', { name: base })}</SettingHint>
          </>
        )}
      </SettingRow>
    );
  };

  const required = t('validation.required');
  const whole = (min: number) =>
    wholeIn(min, Number.MAX_SAFE_INTEGER, t('registry.settings.errors.atLeastOne'), required);
  // The backend's ranges (openapi `UpdateFarmSettingsRequestDTO`).
  const range = (min: number, max: number) =>
    wholeIn(min, max, t('registry.settings.errors.range', { min, max }), required);
  const windowOptions = WINDOWS.map((value) => ({
    value,
    label: t(`registry.settings.windowOptions.${value}`),
  }));
  /** An option row: the segment for a writer, the chosen label for a reader (owner Q341 a). */
  const optionRow = <V extends string | number>(
    key: 'payPeriod' | 'payDay',
    field: 'wagePayPeriod' | 'wagePayWeekday',
    options: readonly { value: V; label: string }[],
    value: V | undefined,
    toastLabel: string,
  ) => {
    const { label, description } = row(key);
    return (
      <SettingRow label={label} description={description}>
        {value === undefined ? (
          allFarms
        ) : canWrite ? (
          <OptionSetting
            label={label}
            toastLabel={toastLabel}
            options={options}
            value={value}
            onSave={(next) => save({ [field]: next })}
          />
        ) : (
          <SettingText>
            {options.find((option) => option.value === value)?.label ?? '—'}
          </SettingText>
        )}
      </SettingRow>
    );
  };
  const windowRow = row('window');
  const fuelRow = typed(
    'fuel',
    'fuelTolPct',
    String,
    // A whole number 0..100 (owner Q517 a).
    range(0, 100),
    { disabled: true },
  );

  return (
    // One column, gap 14 (P:2751-2753); no section nav (P:10063).
    <div className="flex flex-col gap-[14px]">
      <Section icon={Trees} title={t('registry.settings.sections.land')}>
        {typed(
          'startPoint',
          'defaultStartPoint',
          (value) => value,
          (text) => ({ value: text.trim() || null }),
          {
            placeholder: t('registry.settings.rows.startPoint.placeholder'),
          },
        )}
        {typed(
          'rowSpacing',
          'defaultRowSpacingCm',
          formatMetres,
          (text) => {
            const parsed = decimalIn(
              2,
              (value) => value > 0,
              t('registry.settings.errors.metres'),
              required,
            )(text);
            return 'value' in parsed && parsed.value !== null
              ? { value: Math.round(parsed.value * 100) }
              : parsed;
          },
          { placeholder: shown(defaults?.defaultRowSpacingCm, formatMetres) },
        )}
        {termRow('level2', 'terminologyL2', t('farm.terms.level2'))}
        {termRow('level3', 'terminologyL3', t('farm.terms.level3'))}
      </Section>
      <Section icon={Sprout} title={t('registry.settings.sections.agro')}>
        {typed('dose', 'dosePct', String, range(1, 1000), {
          placeholder: shown(defaults?.dosePct),
        })}
        {typed('norm', 'normPct', String, range(1, 99), {
          placeholder: shown(defaults?.normPct),
        })}
      </Section>
      <Section icon={Wallet} title={t('registry.settings.sections.pay')}>
        {optionRow(
          'payPeriod',
          'wagePayPeriod',
          PAY_PERIODS.map((value) => ({
            value,
            label: t(`registry.settings.payPeriods.${value}`),
          })),
          data?.wagePayPeriod,
          t('registry.settings.rows.payPeriod.label'),
        )}
        <SalaryStartRow
          key={farmId ?? 'all'}
          data={data}
          farmId={farmId}
          farmName={farmName}
          isOwner={isOwner}
          archived={archived}
        />
        {optionRow(
          'payDay',
          'wagePayWeekday',
          PAY_DAYS.map((value) => ({ value, label: t(`registry.settings.payDays.${value}`) })),
          data?.wagePayWeekday,
          t('registry.settings.rows.payDay.toast'),
        )}
      </Section>
      <Section icon={Bell} title={t('registry.settings.sections.alerts')}>
        {typed('lease', 'leaseWarnDays', String, range(1, 366), {
          placeholder: shown(defaults?.leaseWarnDays),
        })}
        {typed('tara', 'taraWarnDays', String, whole(1), {
          placeholder: shown(defaults?.taraWarnDays),
        })}
        {canWrite && data ? (
          // Q339 b, Q17: the fuel tolerance waits for Texnika (no reader yet); stored by the backend (fuelTolPct).
          <ComingSoon className="block">{fuelRow}</ComingSoon>
        ) : (
          fuelRow
        )}
        {typed('lot', 'lotWarnDays', String, whole(1))}
        <SettingRow label={windowRow.label} description={windowRow.description}>
          {!data ? (
            allFarms
          ) : data.belowNormWindowDays == null ? (
            notStored
          ) : canWrite ? (
            // Q339 b: live since Xəbərdarlıqlar reads it (group BF, BF2a; the period chips there write the same key).
            <OptionSetting
              label={windowRow.label}
              options={windowOptions}
              value={data.belowNormWindowDays}
              onSave={(next) => save({ belowNormWindowDays: next })}
            />
          ) : (
            <SettingText>
              {windowOptions.find((option) => option.value === data.belowNormWindowDays)?.label ??
                '—'}
            </SettingText>
          )}
        </SettingRow>
      </Section>
    </div>
  );
}
