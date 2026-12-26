import { STRAPI_URL as baseUrl } from '$lib/server/strapiUrl.js';

const HEALTH_URL = baseUrl + '/api/cuntries/5';
const RECHECK_MS = 2000;

/** True from a confirmed outage until the backend answers again: one alert per outage. */
let down = false;

/** A server that is fully down refuses the connection, which `fetch` throws. */
async function isUp() {
  try {
    return (await fetch(HEALTH_URL)).ok;
  } catch {
    return false;
  }
}

async function alertTelegram() {
  // Telegram bot token is a secret — must not carry the public VITE_ prefix.
  // Falls back to the old VITE_ names until the deploy env is renamed (see docs).
  const token = process.env.TELEGRAM_BOT_TOKEN || import.meta.env.VITE_TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID || import.meta.env.VITE_TELEGRAM_CHAT_ID;
  const query = new URLSearchParams({ chat_id: chatId, text: 'השרת נפל\nיאללה לתקן' });
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage?${query}`);
    if (!res.ok) console.error('[cron] telegram alert refused:', res.status);
    return res.ok;
  } catch {
    // The error text carries the address, and the address carries the token.
    console.error('[cron] telegram alert failed');
    return false;
  }
}

export async function GET() {
  if (await isUp()) {
    down = false;
  } else if (!down) {
    // One slow answer is not an outage: ask again before waking anyone.
    await new Promise((resolve) => setTimeout(resolve, RECHECK_MS));
    if (!(await isUp())) down = await alertTelegram();
  }
  return new Response('Hello Cron!');
}
