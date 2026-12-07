/**
 * The Microsoft Store listing of the Windows app — pure, no I/O.
 *
 * The Store build (MSIX, `msix-store` feature in src-tauri) is the primary way
 * to get the app on Windows: no SmartScreen warning, and the Store delivers
 * updates. The direct EXE/MSI from GitHub Releases stays as the alternative on
 * /download.
 */

/** The Store product id (Partner Center → "Store ID"). */
export const MS_STORE_ID = '9PKWJRVM2GR5';

/**
 * The public listing. The Store localises it from the browser's own language,
 * so no `hl`/`gl` is added here.
 */
export const MS_STORE_URL = `https://apps.microsoft.com/detail/${MS_STORE_ID}`;

/**
 * Whether this page is open inside our own Windows app — its WebView2 user
 * agent ends in `1lev1-desktop/<version>` (src-tauri/src/desktop.rs). There a
 * "get the app" link only sends someone to install what they are already in.
 *
 * @param {string | undefined | null} userAgent
 */
export function isOurDesktopApp(userAgent) {
  return /(^|\s)1lev1-desktop\//.test(userAgent || '');
}
