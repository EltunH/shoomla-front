import { OctagonAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { Button } from './Button';

type ErrorStateProps = {
  error: unknown;
  onRetry?: () => void;
};

/** Failed data view: user-facing message for the error code plus a retry button. */
export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-[10px] rounded-card border border-danger-border bg-danger-tint px-[22px] py-[30px] text-center"
    >
      <OctagonAlert aria-hidden className="size-[22px] text-danger" />
      <p className="text-card-title font-bold text-danger-strong">
        {t('common.states.errorTitle')}
      </p>
      <p className="max-w-[420px] text-compact text-danger-strong">{t(errorMessageKey(error))}</p>
      {onRetry && (
        <Button variant="secondary" size="md" onClick={onRetry}>
          {t('common.actions.retry')}
        </Button>
      )}
    </div>
  );
}
