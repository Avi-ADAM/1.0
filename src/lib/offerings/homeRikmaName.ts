/**
 * The name a member's home rikma is created with. The approval page shows it before
 * the server uses it, so both take it from here.
 */
export const homeRikmaName = (username: string | null | undefined): string =>
  username ? `הרקמה של ${username}` : 'הרקמה שלי';
