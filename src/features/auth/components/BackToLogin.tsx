import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ROUTES } from '@/shared/config/routes';
import type { authStateOf } from '../schemas';

/** «Girişə qayıt» above an auth form (P:134-145); `state` hands the login e-mail back (P:16739). */
export function BackToLogin({ state }: { state?: ReturnType<typeof authStateOf> }) {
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
