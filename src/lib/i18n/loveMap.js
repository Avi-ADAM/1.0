/**
 * The map of who signed the agreement lives on the agreement site only. A
 * language there is a path (`/he/love`); English has none.
 */
const AGREEMENT_SITE = 'https://agreement.1lev1.com';

/** @param {string | null | undefined} lang */
export const loveMapUrl = (lang) => `${AGREEMENT_SITE}${!lang || lang === 'en' ? '' : `/${lang}`}/love`;
