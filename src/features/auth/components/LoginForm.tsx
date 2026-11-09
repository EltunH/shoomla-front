import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { errorMessageKey, isApiError } from '@/shared/api';
import { ROUTES } from '@/shared/config/routes';
import { useFieldError } from '@/shared/i18n';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, Field, Input } from '@/shared/ui';
import { useLoginMutation } from '../api/useLoginMutation';
import { loginFormSchema } from '../schemas';
import type { CurrentUser, LoginForm as LoginFormValues } from '../types';

type LoginFormProps = {
  onSuccess: (user: CurrentUser) => void;
  /** Locked from outside (a logout still running). */
  isBusy?: boolean;
};

// One generic message for every credential failure: the backend never says which part was wrong (3.1.4 q1).
function loginErrorKey(error: unknown) {
  if (isApiError(error) && error.status === 401) return 'auth.invalidCredentials' as const;
  return errorMessageKey(error);
}

export function LoginForm({ onSuccess, isBusy = false }: LoginFormProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const login = useLoginMutation();
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '', rememberMe: true },
  });
  const { errors } = form.formState;
  // One request at a time (owner rule 2026-11-09): taken at the submit, before the async validation.
  const inFlight = useInFlight();

  const handleSubmit = form.handleSubmit((values) => {
    if (isBusy) return;
    return login.mutateAsync(values, { onSuccess });
  });

  return (
    // Spacing measured on the prototype login (L105-121): fields 28 / 16, link row 14, button 22.
    <form
      onSubmit={(event) => {
        event.preventDefault();
        inFlight.run(handleSubmit);
      }}
      noValidate
      className="flex flex-col"
    >
      <div className="mb-7">
        <h1 className="text-auth-title font-bold tracking-[-0.02em] text-ink">
          {t('auth.loginTitle')}
        </h1>
        <p className="mt-1.5 text-input text-muted">{t('auth.loginSubtitle')}</p>
      </div>
      {login.isError && (
        <div className="mb-4">
          <Callout tone="danger">{t(loginErrorKey(login.error))}</Callout>
        </div>
      )}
      <Field label={t('auth.email')} size="large" error={fieldError(errors.email)}>
        {(control) => (
          <Input
            {...control}
            {...form.register('email')}
            type="email"
            autoComplete="username"
            placeholder={t('auth.emailPlaceholder')}
          />
        )}
      </Field>
      <div className="mt-4">
        <Field label={t('auth.password')} size="large" error={fieldError(errors.password)}>
          {(control) => (
            <Input
              {...control}
              {...form.register('password')}
              type="password"
              autoComplete="current-password"
            />
          )}
        </Field>
      </div>
      {/* The prototype has no «remember me»; the backend flag is sent as true (rememberMe default). */}
      <div className="mt-[14px] flex justify-end">
        <Link
          to={ROUTES.forgotPassword}
          className="text-body font-semibold text-brand-600 hover:text-brand-700"
        >
          {t('auth.forgotLink')}
        </Link>
      </div>
      <Button
        type="submit"
        size="block"
        className="mt-[22px] text-[15px]"
        loading={inFlight.pending || isBusy}
      >
        {t('auth.submit')}
      </Button>
    </form>
  );
}
