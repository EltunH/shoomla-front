import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { errorMessageKey, isApiError } from '@/shared/api';
import { ROUTES } from '@/shared/config/routes';
import { useFieldError } from '@/shared/i18n';
import { useInFlight } from '@/shared/lib/useInFlight';
import { z } from 'zod';
import { Button, Callout, Field, Input, toast } from '@/shared/ui';
import { useLoginMutation } from '../api/useLoginMutation';
import { roleLabelOf } from '../permissions';
import { authStateOf, loginFormSchema } from '../schemas';
import type { CurrentUser, LoginForm as LoginFormValues } from '../types';

type LoginFormProps = {
  onSuccess: (user: CurrentUser) => void;
  /** Locked from outside (a logout still running). */
  isBusy?: boolean;
};

// One generic message for every credential failure: the backend never says which part was wrong (3.1.4 q1). After a
// correct password a deactivated account has its own (owner OQ-7 a, P:16722; 403 FORBIDDEN_SCOPE rule AN-279, cmp-core #8),
// in the same box (Q429 a).
function loginErrorKey(error: unknown) {
  if (isApiError(error) && error.status === 401) return 'auth.invalidCredentials' as const;
  if (isApiError(error) && error.code === 'FORBIDDEN_SCOPE' && error.rule === '3.1-deactivated') {
    return 'auth.deactivated' as const;
  }
  return errorMessageKey(error);
}

const suspendedSchema = z.object({ reason: z.string().nullable().optional() });

function suspendedReason(error: unknown): string | null | undefined {
  if (!isApiError(error) || error.code !== 'FORBIDDEN_SCOPE' || error.rule !== '3.1-suspended') {
    return undefined;
  }
  return suspendedSchema.safeParse(error.details).data?.reason ?? null;
}

const noModuleSchema = z.object({
  roles: z.array(z.object({ role: z.string(), name: z.string().nullable() })),
});

/**
 * The roles of a refusal because they see no module on any farm (P:16727-16732; group RE4, owner Q490 a; AN-313), or
 * null for any other answer.
 */
function noModuleRoles(error: unknown) {
  if (!isApiError(error) || error.rule !== 'role-no-module') return null;
  return noModuleSchema.safeParse(error.details).data?.roles ?? [];
}

export function LoginForm({ onSuccess, isBusy = false }: LoginFormProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const login = useLoginMutation();
  const state = authStateOf(useLocation().state);
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    // Back from «Parolu bərpa et» with the e-mail typed here (P:16739).
    defaultValues: { email: state.email ?? '', password: '', rememberMe: true },
  });
  const { errors } = form.formState;
  const email = useWatch({ control: form.control, name: 'email' });
  // One request at a time (owner rule 2026-11-09): taken at the submit, before the async validation.
  const inFlight = useInFlight();

  const handleSubmit = form.handleSubmit((values) => {
    if (isBusy) return;
    return login.mutateAsync(values, {
      onSuccess,
      onError: (error) => {
        // The prototype's text in its green toast (P:16731, `_toastKind` P:7538), as the app's own refusal (AR-28).
        const roles = noModuleRoles(error);
        if (roles)
          toast.success(
            t('auth.noModule', {
              role: roles.map((item) => item.name ?? roleLabelOf(item, t)).join('», «'),
            }),
          );
      },
    });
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
      {login.isError &&
        !noModuleRoles(login.error) &&
        (() => {
          const reason = suspendedReason(login.error);
          if (reason !== undefined) {
            return (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-danger-border bg-danger-tint p-4 text-sm text-danger-strong"
              >
                <p className="font-semibold">{t('auth.suspended.title')}</p>
                <p className="mt-1 text-xs">{t('auth.suspended.body')}</p>
                {reason && (
                  <p className="mt-2 text-xs font-medium">
                    {t('auth.suspended.reason', { reason })}
                  </p>
                )}
              </div>
            );
          }
          return (
            <div className="mb-4">
              <Callout tone="danger">{t(loginErrorKey(login.error))}</Callout>
            </div>
          );
        })()}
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
          // The forgot form opens with this e-mail (`resetEmail || email`, P:16739; audit AR-25).
          state={{ ...state, email }}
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
