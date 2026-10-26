import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { errorMessageKey } from '@/shared/api';
import { ROUTES } from '@/shared/config/routes';
import { useFieldError } from '@/shared/i18n';
import { Button, Callout, Field, Input } from '@/shared/ui';
import { useForgotPasswordMutation } from '../api/useForgotPasswordMutation';
import { forgotPasswordFormSchema } from '../schemas';
import type { ForgotPasswordForm } from '../types';

function BackToLogin() {
  const { t } = useTranslation();
  return (
    <Link
      to={ROUTES.login}
      className="inline-flex items-center gap-1.5 text-body font-semibold text-muted hover:text-ink-2"
    >
      <ArrowLeft aria-hidden className="size-[15px]" />
      {t('auth.backToLogin')}
    </Link>
  );
}

/**
 * Forgot password -> "sent" confirmation (prototype L118-139). The sent screen is shown whatever the backend
 * knows about the address: the response is identical by design (enumeration protection, 3.1.4 q7).
 */
export function ForgotPasswordFlow() {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const forgot = useForgotPasswordMutation();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: '' },
  });

  const send = (values: ForgotPasswordForm) => {
    forgot.mutate(values, { onSuccess: () => setSentTo(values.email) });
  };

  if (sentTo) {
    return (
      <div className="flex flex-col items-start gap-4">
        <span className="flex size-[60px] items-center justify-center rounded-full bg-brand-100">
          <MailCheck aria-hidden className="size-7 text-brand-600" />
        </span>
        <h1 className="text-page-title font-bold text-ink">{t('auth.sentTitle')}</h1>
        <p className="text-input text-ink-3">
          <Trans
            i18nKey="auth.sentText"
            values={{ email: sentTo }}
            components={{ strong: <strong /> }}
          />
        </p>
        <Button asChild size="block">
          <Link to={ROUTES.login}>{t('auth.backToLogin')}</Link>
        </Button>
        <p className="text-body text-muted">
          {t('auth.sentNoLink')}{' '}
          <button
            type="button"
            onClick={() => send({ email: sentTo })}
            disabled={forgot.isPending}
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            {t('auth.resend')}
          </button>
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => void form.handleSubmit(send)(event)}
      noValidate
      className="flex flex-col gap-4"
    >
      <BackToLogin />
      <div>
        <h1 className="text-auth-title font-bold tracking-[-0.02em] text-ink">
          {t('auth.forgotTitle')}
        </h1>
        <p className="mt-1 text-input text-muted">{t('auth.forgotText')}</p>
      </div>
      {forgot.isError && <Callout tone="danger">{t(errorMessageKey(forgot.error))}</Callout>}
      <Field label={t('auth.email')} error={fieldError(form.formState.errors.email)}>
        {(control) => (
          <Input
            {...control}
            {...form.register('email')}
            type="email"
            autoComplete="email"
            placeholder={t('auth.emailPlaceholder')}
          />
        )}
      </Field>
      <Button type="submit" size="block" disabled={forgot.isPending} aria-busy={forgot.isPending}>
        {t('auth.sendLink')}
      </Button>
    </form>
  );
}
