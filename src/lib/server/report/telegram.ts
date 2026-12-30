/** A line to the team's Telegram group about reports: that there is one, never what it says or whose it is. */
import { env } from '$env/dynamic/private';

export async function tellTeam(text: string): Promise<void> {
  await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN_NEW}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: env.NEW_TELEGRAM, text })
  })
    // Telegram answers a wrong group or token with an error, not by failing.
    .then((res) => res.ok || console.error(`[content report] Telegram refused the line (HTTP ${res.status})`))
    .catch((e) => console.error('[content report] Telegram was not told', e));
}
