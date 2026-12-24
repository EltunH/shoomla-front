import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { isApiError } from '@/shared/api';
import { PLATFORM_ROUTES } from '@/shared/config/routes';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Field, Input } from '@/shared/ui';
import { platformApi } from '../api/platformApi';
import { usePlatformAuthStore } from '../store/usePlatformAuthStore';

export function PlatformLoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const hasSession = usePlatformAuthStore((s) => s.accessToken !== null);
  const startSession = usePlatformAuthStore((s) => s.startSession);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const submit = useInFlight();

  const from = (location.state as { from?: string } | null)?.from ?? PLATFORM_ROUTES.overview;

  if (hasSession) {
    return <Navigate to={from} replace />;
  }

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError(t('platform.login.required'));
      return;
    }
    submit.run(async () => {
      try {
        const res = await platformApi.login({ email: trimmedEmail, password });
        startSession(res.accessToken);
        void navigate(from, { replace: true });
      } catch (err) {
        if (isApiError(err) && err.status === 401) {
          setError(t('platform.login.invalid'));
        } else if (isApiError(err) && err.status === 429) {
          setError(t('common.errors.rateLimited'));
        } else {
          setError(t('platform.login.failed'));
        }
      }
    });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-white p-6 shadow-xl sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-lg font-bold text-white">
            S
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">{t('platform.brand')}</h1>
            <p className="text-xs text-slate-500">{t('platform.subtitle')}</p>
          </div>
        </div>

        <h2 className="mb-4 text-base font-semibold text-slate-900">{t('platform.login.title')}</h2>

        {error !== null && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label={t('platform.login.email')}>
            {(controlProps) => (
              <Input
                {...controlProps}
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@shoomla.az"
              />
            )}
          </Field>

          <Field label={t('platform.login.password')}>
            {(controlProps) => (
              <Input
                {...controlProps}
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </Field>

          <Button type="submit" className="w-full" loading={submit.pending}>
            {t('platform.login.submit')}
          </Button>
        </form>
      </div>
    </div>
  );
}
