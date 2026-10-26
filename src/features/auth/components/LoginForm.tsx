import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { errorMessageKey, isApiError } from '@/shared/api';
import { ROUTES } from '@/shared/config/routes';
import { useFieldError } from '@/shared/i18n';
import { Button, Callout, Checkbox, Field, Input } from '@/shared/ui';
import { useLoginMutation } from '../api/useLoginMutation';
import { loginFormSchema } from '../schemas';
import type { CurrentUser, LoginForm as LoginFormValues } from '../types';

type LoginFormProps = {
  onSuccess: (user: CurrentUser) => void;
};

// One generic message for every credential failure: the backend never says which part was wrong (3.1.4 q1).
function loginErrorKey(error: unknown) {
  if (isApiError(error) && error.status === 401) return 'auth.invalidCredentials' as const;
  return errorMessageKey(error);
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const login = useLoginMutation();
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '', rememberMe: true },
  });
  const { errors } = form.formState;

  const handleSubmit = form.handleSubmit((values) => {
    login.mutate(values, { onSuccess });
  });

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-4">
      <div>
        <h1 className="text-auth-title font-bold tracking-[-0.02em] text-ink">
          {t('auth.loginTitle')}
        </h1>
        <p className="mt-1 text-input text-muted">{t('auth.loginSubtitle')}</p>
      </div>
      {login.isError && <Callout tone="danger">{t(loginErrorKey(login.error))}</Callout>}
      <Field label={t('auth.email')} error={fieldError(errors.email)}>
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
      <Field label={t('auth.password')} error={fieldError(errors.password)}>
        {(control) => (
          <Input
            {...control}
            {...form.register('password')}
            type="password"
            autoComplete="current-password"
          />
        )}
      </Field>
      <div className="flex items-center justify-between gap-3">
        <Checkbox label={t('auth.rememberMe')} {...form.register('rememberMe')} />
        <Link
          to={ROUTES.forgotPassword}
          className="text-body font-semibold text-brand-600 hover:text-brand-700"
        >
          {t('auth.forgotLink')}
        </Link>
      </div>
      <Button type="submit" size="block" disabled={login.isPending} aria-busy={login.isPending}>
        {t('auth.submit')}
      </Button>
    </form>
  );
}
