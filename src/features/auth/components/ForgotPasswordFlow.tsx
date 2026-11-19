import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { errorMessageKey } from '@/shared/api';
import { ROUTES } from '@/shared/config/routes';
import { useFieldError } from '@/shared/i18n';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, Field, Input, LoadingLabel } from '@/shared/ui';
import { useForgotPasswordMutation } from '../api/useForgotPasswordMutation';
import { authStateOf, forgotPasswordFormSchema } from '../schemas';
import type { ForgotPasswordForm } from '../types';

function BackToLogin({ state }: { state: ReturnType<typeof authStateOf> }) {
  const { t } = useTranslation();
  return (
    <Link
      to={ROUTES.login}
      state={state}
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
  // The login e-mail comes in and goes back with «Girişə qayıt», so the next visit is filled again (P:16739).
  const state = authStateOf(useLocation().state);
  const form = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: state.email ?? '' },
  });

  // One request at a time for the form and the resend (owner rule 2026-11-09).
  const inFlight = useInFlight();
  const send = (values: ForgotPasswordForm) =>
    forgot.mutateAsync(values, { onSuccess: () => setSentTo(values.email) });

  if (sentTo) {
    return (
      // Centred like the prototype: 60px tile, 20 / 10 / 24 / 14px spacing.
      <div className="text-center">
        <span className="mx-auto mb-5 flex size-[60px] items-center justify-center rounded-full bg-brand-100">
          <MailCheck aria-hidden className="size-7 text-brand-600" />
        </span>
        <h1 className="text-page-title font-bold tracking-[-0.02em] text-ink">
          {t('auth.sentTitle')}
        </h1>
        <p className="mt-2.5 text-input leading-[1.6] text-muted">
          <Trans
            i18nKey="auth.sentText"
            values={{ email: sentTo }}
            components={{ strong: <strong /> }}
          />
        </p>
        <Button asChild size="block" className="mt-6">
          <Link to={ROUTES.login} state={state}>
            {t('auth.backToLogin')}
          </Link>
        </Button>
        <p className="mt-[14px] text-body text-muted">
          {t('auth.sentNoLink')}{' '}
          <button
            type="button"
            onClick={() => inFlight.run(() => send({ email: sentTo }))}
            disabled={inFlight.pending}
            aria-busy={inFlight.pending || undefined}
            className="relative font-semibold text-brand-600 hover:text-brand-700 disabled:cursor-not-allowed"
          >
            <LoadingLabel loading={inFlight.pending}>{t('auth.resend')}</LoadingLabel>
          </button>
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        inFlight.run(form.handleSubmit(send));
      }}
      noValidate
    >
      {/* Spacing as measured on the prototype: 18 / 6 / 26 / 22px. */}
      <div className="mb-[18px] flex">
        <BackToLogin state={state} />
      </div>
      <h1 className="text-auth-title font-bold tracking-[-0.02em] text-ink">
        {t('auth.forgotTitle')}
      </h1>
      <p className="mt-1.5 text-input leading-[1.55] text-muted">{t('auth.forgotText')}</p>
      {forgot.isError && (
        <Callout tone="danger" className="mt-4">
          {t(errorMessageKey(forgot.error))}
        </Callout>
      )}
      <div className="mt-[26px]">
        <Field label={t('auth.email')} size="large" error={fieldError(form.formState.errors.email)}>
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
      </div>
      <Button type="submit" size="block" className="mt-[22px]" loading={inFlight.pending}>
        {t('auth.sendLink')}
      </Button>
    </form>
  );
}
