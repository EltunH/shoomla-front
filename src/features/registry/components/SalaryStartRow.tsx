import { Check } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSetSalaryStartMutation, type FarmSettingsFull } from '@/features/farm-scope';
import { errorMessageKey, isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/format';
import { ConfirmDialog, Input, toast } from '@/shared/ui';
import { SettingHint, SettingRow, SettingText } from './SettingControls';

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
/** This month on the device, `YYYY-MM`: a pre-check only, the backend judges by the orchard's day (K-16). */
const thisMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

/**
 * The window of a 422 `3.16.5-salary-start` (`details {field: 'month', min, max}`, BE farm-settings.service.ts:424-430):
 * a month after the orchard's current one or more than 36 before it; null for any other error.
 */
function salaryWindowOf(error: unknown): { min: string; max: string } | null {
  if (!isApiError(error) || error.code !== 'VALIDATION' || error.rule !== '3.16.5-salary-start')
    return null;
  const { details } = error;
  if (typeof details !== 'object' || details === null) return null;
  const min = 'min' in details ? details.min : null;
  const max = 'max' in details ? details.max : null;
  return typeof min === 'string' && MONTH.test(min) && typeof max === 'string' && MONTH.test(max)
    ? { min, max }
    : null;
}

/**
 * «Maaş uçotunun başlanğıc ayı» (P:10009-10014, P:4042-4047, P:16875-16877; S3 RS4b): per orchard, the Sahib's only,
 * written once (owner 25.10, `sources/wiki/log.md:204`); not after the current month (owner Q342 a). In this order:
 * «Bütün bağlar» asks for an orchard, a set month is text with «dəyişdirilmir», another role reads «yazılmayıb», the
 * Sahib gets the month input and «Təsdiqlə…» with the confirm. The parent keys the row by orchard, so a typed month
 * never follows an orchard switch (Q343 a).
 */
export function SalaryStartRow({
  data,
  farmId,
  farmName,
  isOwner,
  archived,
}: {
  /** null = «Bütün bağlar». */
  data: FarmSettingsFull | null;
  farmId: string | null;
  farmName: string;
  isOwner: boolean;
  /** An archived farm: the backend refuses the write (422 F09-1, owner decision 6a). */
  archived: boolean;
}) {
  const { t } = useTranslation();
  const mutation = useSetSalaryStartMutation();
  const [draft, setDraft] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  /** The backend's window after a 422 (the device cannot know the orchard's 36 months back). */
  const [windowError, setWindowError] = useState<string | null>(null);
  const monthText = (month: string) => ({
    month: t(`finance.salary.months.m${month.slice(5, 7)}` as 'finance.salary.months.m01'),
    year: month.slice(0, 4),
  });
  const monthName = (month: string) => {
    const { month: name, year } = monthText(month);
    return `${name} ${year}`;
  };
  const isFuture = MONTH.test(draft) && draft > thisMonth();
  const fieldError = isFuture ? t('registry.settings.salaryStart.future') : windowError;
  const canAsk = MONTH.test(draft) && !isFuture;

  const control = () => {
    if (!data || !farmId)
      return <SettingText>{t('registry.settings.salaryStart.allFarms')}</SettingText>;
    if (data.salaryStartMonth) {
      // Who and when are a mock extra (AN-273): the backend keeps the month only, «—» without them (owner Q518 a).
      const { salaryStartSetByName: setByName, salaryStartSetAt: setAt } = data;
      return (
        <>
          <SettingText>
            {t('registry.settings.salaryStart.set', {
              ...monthText(data.salaryStartMonth),
              who: setByName || '—',
              when: setAt ? formatDateTime(setAt) : '—',
            })}
          </SettingText>
          <SettingHint>{t('registry.settings.salaryStart.locked')}</SettingHint>
        </>
      );
    }
    if (archived) return <SettingText>{t('registry.settings.salaryStart.archived')}</SettingText>;
    if (!isOwner) return <SettingText>{t('registry.settings.salaryStart.ownerOnly')}</SettingText>;
    return (
      <>
        <div className="flex flex-wrap items-center gap-2">
          {/* type=month 170 wide, 44 high, radius 8, 13px (P:2798-2803). */}
          <Input
            type="month"
            aria-label={t('registry.settings.rows.salaryStart.label')}
            aria-invalid={fieldError ? true : undefined}
            max={thisMonth()}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              setWindowError(null);
            }}
            className="min-h-11 w-[170px] rounded-lg text-[13px]"
          />
          {/* «Təsdiqlə…» (P:10014): #cbd5e1 not-allowed until a valid month, then #16a34a. */}
          <button
            type="button"
            disabled={!canAsk}
            onClick={() => setIsAsking(true)}
            className={cn(
              'min-h-11 rounded-lg px-[14px] text-[12.5px] font-bold text-white',
              canAsk ? 'cursor-pointer bg-brand-600' : 'cursor-not-allowed bg-[#cbd5e1]',
            )}
          >
            {t('registry.settings.salaryStart.ask')}
          </button>
        </div>
        {fieldError && (
          <p role="alert" className="mt-[5px] text-[11.5px] text-danger">
            {fieldError}
          </p>
        )}
        <ConfirmDialog
          open={isAsking}
          onOpenChange={setIsAsking}
          title={t('registry.settings.salaryStart.title')}
          tone="primary"
          width="salaryStart"
          icon={<Check aria-hidden className="size-4" />}
          cancelLabel={t('registry.settings.salaryStart.back')}
          confirmLabel={t('registry.settings.salaryStart.confirm')}
          onConfirm={() =>
            mutation.mutateAsync({ farmId, month: draft }).then(
              () => {
                setIsAsking(false);
                setDraft('');
                toast.success(t('registry.settings.salaryStart.done', monthText(draft)));
              },
              (failure: unknown) => {
                const bounds = salaryWindowOf(failure);
                if (bounds) {
                  setIsAsking(false);
                  setWindowError(
                    t('registry.settings.salaryStart.window', {
                      min: monthName(bounds.min),
                      max: monthName(bounds.max),
                    }),
                  );
                } else if (isApiError(failure) && failure.code === 'DUPLICATE') {
                  // Another tab wrote a month meanwhile: the re-read shows it (the row turns to text).
                  setIsAsking(false);
                  toast.error(t('registry.settings.salaryStart.duplicate'));
                } else {
                  toast.error(t(errorMessageKey(failure)));
                }
              },
            )
          }
        >
          <p>{t('registry.settings.salaryStart.text', { farm: farmName, ...monthText(draft) })}</p>
        </ConfirmDialog>
      </>
    );
  };

  return (
    <SettingRow
      label={t('registry.settings.rows.salaryStart.label')}
      description={t('registry.settings.rows.salaryStart.description')}
    >
      {control()}
    </SettingRow>
  );
}
