//create a server with telegraf to listen for new messages
import { Telegraf } from 'telegraf';
import { Markup } from 'telegraf';

import { env } from '$env/dynamic/private';

let appIds = [];
//token new
const Token = env.TELEGRAM_BOT_TOKEN_NEW;
const bot = new Telegraf(Token);

bot.start((ctx) => {
    console.log(ctx.chat.id)
  //check if the chat_id is in our list
  if (appIds.includes(ctx.chat.id)) {
    ctx.reply('Welcome to 1💗1', {
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
      reply_markup: Markup.inlineKeyboard([
        Markup.button.url('<<to 1💗1>>', 'https://1lev1.com/lev')
      ]).reply_markup
    });
  } else {
    ctx.reply('Welcome to 1💗1', {
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
      reply_markup: Markup.inlineKeyboard([
        Markup.button.url(
          '<<to registration להרשמה>>',
          'https://1lev1.com'
        ),
        Markup.button.url(
          '<<login להתחברות >>',
          'https://1lev1.com/login'
        ),
        Markup.button.url(
          '<<register for nutification הרשמה לעדכונים>>',
          'https://1lev1.com/me'
        )
      ]).reply_markup
    });
  }
});
bot.help((ctx) => ctx.reply('Send me a sticker'));

export default bot;
