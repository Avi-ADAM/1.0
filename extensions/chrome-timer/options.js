import { DEFAULT_ORIGIN, getOrigin } from './api.js';

const t = (k) => chrome.i18n.getMessage(k) || k;
document.documentElement.dir = chrome.i18n.getMessage('@@bidi_dir') || 'ltr';
for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);

const input = document.getElementById('origin');
const status = document.getElementById('status');
input.value = await getOrigin();

document.getElementById('save').addEventListener('click', async () => {
  let url;
  try {
    url = new URL(input.value.trim() || DEFAULT_ORIGIN);
  } catch {
    status.textContent = t('originInvalid');
    return;
  }
  const origin = url.origin;
  const own = /(^|\.)1lev1\.com$/.test(url.hostname) && url.protocol === 'https:';
  // A local dev server is not covered by the manifest's host permissions:
  // ask for it (a user gesture, so Chrome shows its own prompt).
  if (!own) {
    const ok = await chrome.permissions.request({ origins: [`${origin}/*`] }).catch(() => false);
    if (!ok) {
      status.textContent = t('originDenied');
      return;
    }
  }
  await chrome.storage.sync.set({ origin });
  status.textContent = t('saved');
});
