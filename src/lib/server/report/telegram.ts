/** A line to the team's Telegram: that there is something to look at, never what it says or whose it is. */
import { env } from '$env/dynamic/private';

/** Whether Telegram took the line. Never rejects. */
export async function reachTeam(text: string): Promise<boolean> {
  return fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN_NEW}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: env.NEW_TELEGRAM, text })
  })
    // Telegram answers a wrong group or token with an error, not by failing.
    .then((res) => {
      if (!res.ok) console.error(`[team line] Telegram refused the line (HTTP ${res.status})`);
      return res.ok;
    })
    .catch((e) => {
      console.error('[team line] Telegram was not told', e);
      return false;
    });
}

export async function tellTeam(text: string): Promise<void> {
  await reachTeam(text);
}
