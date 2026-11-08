// Gate FW-08 round 2 preloader: the dev server reloads the app page (Vite HMR) whenever another session edits a file,
// which wipes the in-page MSW db mid-run. This answers the Vite websocket with a mock that never sends, so no reload
// reaches the page. Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs <script> [args]
import { chromium } from '@playwright/test';

const launch = chromium.launch.bind(chromium);
chromium.launch = async (options) => {
  const browser = await launch(options);
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (opts) => {
    const context = await newContext(opts);
    await context.routeWebSocket(/localhost:5173/, () => {});
    return context;
  };
  return browser;
};
