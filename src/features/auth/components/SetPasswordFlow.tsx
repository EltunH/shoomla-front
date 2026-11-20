import { zodResolver } from '@hookform/resolvers/zod';
import type { TFunction } from 'i18next';
import { CircleCheck, Link2Off } from 'lucide-react';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { errorMessageKey, isApiError } from '@/shared/api';
import { ROUTES } from '@/shared/config/routes';
import { useFieldError } from '@/shared/i18n';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, Field, Input } from '@/shared/ui';
import { useSetPasswordMutation } from '../api/useSetPasswordMutation';
import { PASSWORD_MIN, setPasswordFormSchema } from '../schemas';
import type { SetPasswordForm } from '../types';
import { BackToLogin } from './BackToLogin';

// The backend's policy strings (password.service.ts:45-68): `at least N characters` is matched by pattern, N is
// env-configured (auth.config.ts:52-54).
const MIN_RULE = /^at least (\d+) characters$/;
const RULE_KEYS = {
  'at most 72 bytes': 'auth.setPassword.ruleMaxBytes',
  'at least one letter': 'auth.setPassword.ruleLetter',
  'at least one digit': 'auth.setPassword.ruleDigit',
} as const;
const isRule = (rule: string): rule is keyof typeof RULE_KEYS => rule in RULE_KEYS;

/**
 * The text under «Yeni parol» for a refused password: each policy requirement of a 422 `details.requirements` in its
 * own words, the general text for one the page does not know or a DTO failure on `password`; null for any other error.
 */
function refusedPasswordText(error: unknown, t: TFunction): string | null {
  if (!isApiError(error) || error.code !== 'VALIDATION') return null;
  const { details } = error;
  const requirements =
    typeof details === 'object' &&
    details !== null &&
    'requirements' in details &&
    Array.isArray(details.requirements)
      ? details.requirements
      : null;
  if (!requirements) return error.field === 'password' ? t('auth.setPassword.rejected') : null;
  const texts = requirements.map((rule: unknown) => {
    if (typeof rule !== 'string') return t('auth.setPassword.rejected');
    const min = MIN_RULE.exec(rule)?.[1];
    if (min) return t('auth.setPassword.ruleMin', { min: Number(min) });
    return isRule(rule) ? t(RULE_KEYS[rule]) : t('auth.setPassword.rejected');
  });
  return texts.length ? [...new Set(texts)].join(' ') : t('auth.setPassword.rejected');
}

/** A centred result tile, as the «E-poçt göndərildi» screen (P:147-155): 60px icon tile, 20 / 10 / 24px spacing. */
function ResultTile({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="text-center">
      {icon}
      <h1 className="text-page-title font-bold tracking-[-0.02em] text-ink">{title}</h1>
      {children}
    </div>
  );
}

/**
 * The page the invite and the reset mail link to (`/parol-teyin-et?token=`, owner Q457 a). One neutral page for both
 * (Q473 a): the link carries only the token and nothing reads it before the submit (3.01-auth.md:42-47). Success shows a
 * tile with «Daxil ol» (Q475 a): the backend revokes every session and starts none. Any refused link is one 401 and one
 * text (Q476 a).
 */
export function SetPasswordFlow() {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const setPassword = useSetPasswordMutation();
  // Sent exactly as read: the backend checks the signature of what it issued.
  const token = useSearchParams()[0].get('token') ?? '';
  const form = useForm<SetPasswordForm>({
    resolver: zodResolver(setPasswordFormSchema),
    defaultValues: { password: '', confirm: '' },
  });
  const { errors } = form.formState;
  // One request at a time (owner rule 2026-11-09).
  const inFlight = useInFlight();

  if (setPassword.isSuccess) {
    return (
      <ResultTile
        title={t('auth.setPassword.doneTitle')}
        icon={
          <span className="mx-auto mb-5 flex size-[60px] items-center justify-center rounded-full bg-brand-100">
            <CircleCheck aria-hidden className="size-7 text-brand-600" />
          </span>
        }
      >
        <p className="mt-2.5 text-input leading-[1.6] text-muted">
          {t('auth.setPassword.doneText')}
        </p>
        <Button asChild size="block" className="mt-6">
          {/* Replace: Back must not return to the spent link. */}
          <Link to={ROUTES.login} replace>
            {t('auth.submit')}
          </Link>
        </Button>
      </ResultTile>
    );
  }

  const { error } = setPassword;
  if (!token || (isApiError(error) && error.status === 401)) {
    return (
      <ResultTile
        title={t('auth.setPassword.invalidTitle')}
        icon={
          <span className="mx-auto mb-5 flex size-[60px] items-center justify-center rounded-full bg-danger-tint">
            <Link2Off aria-hidden className="size-7 text-danger-strong" />
          </span>
        }
      >
        <p className="mt-2.5 text-input leading-[1.6] text-muted">
          {t('auth.setPassword.invalidText')}
        </p>
        <p className="mt-2 text-body leading-[1.6] text-muted">
          {t('auth.setPassword.inviteHint')}
        </p>
        <Button asChild size="block" className="mt-6">
          <Link to={ROUTES.forgotPassword}>{t('auth.setPassword.requestLink')}</Link>
        </Button>
        <div className="mt-[14px] flex justify-center">
          <BackToLogin />
        </div>
      </ResultTile>
    );
  }

  const refusedText = refusedPasswordText(error, t);
  const passwordError = fieldError(errors.password) ?? refusedText ?? undefined;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        inFlight.run(
          form.handleSubmit(({ password }) => setPassword.mutateAsync({ token, password })),
        );
      }}
      noValidate
    >
      {/* The forgot screen's frame and spacing (P:134-145): 18 / 6 / 26 / 16 / 22px. */}
      <div className="mb-[18px] flex">
        <BackToLogin />
      </div>
      <h1 className="text-auth-title font-bold tracking-[-0.02em] text-ink">
        {t('auth.setPassword.title')}
      </h1>
      <p className="mt-1.5 text-input leading-[1.55] text-muted">{t('auth.setPassword.text')}</p>
      {setPassword.isError && !refusedText && (
        <Callout tone="danger" className="mt-4">
          {t(errorMessageKey(error))}
        </Callout>
      )}
      <div className="mt-[26px]">
        <Field
          label={t('auth.setPassword.newPassword')}
          size="large"
          // The hint gives way to the error in the same place.
          hint={passwordError ? undefined : t('auth.setPassword.hint', { min: PASSWORD_MIN })}
          error={passwordError}
        >
          {(control) => (
            <Input
              {...control}
              {...form.register('password')}
              type="password"
              autoComplete="new-password"
            />
          )}
        </Field>
      </div>
      <div className="mt-4">
        <Field
          label={t('auth.setPassword.confirmPassword')}
          size="large"
          error={fieldError(errors.confirm)}
        >
          {(control) => (
            <Input
              {...control}
              {...form.register('confirm')}
              type="password"
              autoComplete="new-password"
            />
          )}
        </Field>
      </div>
      <Button type="submit" size="block" className="mt-[22px]" loading={inFlight.pending}>
        {t('auth.setPassword.submit')}
      </Button>
    </form>
  );
}
