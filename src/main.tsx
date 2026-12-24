import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initI18n, useLanguageStore } from '@/shared/i18n';
import '@fontsource-variable/inter';
import '@/app/styles.css';

async function start() {
  await initI18n(useLanguageStore.getState().language);

  // The mock backend must be listening before the first request, or the app would hit a missing API.
  // Read here and not from `env`: Vite puts the value in at build time, so a build for the real backend drops the mock.
  if (import.meta.env.VITE_API_MOCKING === 'true') {
    const { worker } = await import('@/mocks/browser');
    await worker.start({ onUnhandledFrame: 'bypass' });
  }

  // Imported after i18n and MSW are ready: App creates the router, which may fetch on creation.
  const [{ App }, { restoreSession }] = await Promise.all([
    import('@/app/App'),
    import('@/features/auth'),
  ]);
  // Before the first render: a valid refresh cookie brings the session back after a reload.
  await restoreSession();

  const rootElement = document.getElementById('root');
  if (!rootElement) throw new Error('Root element #root is missing in index.html');

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void start();
