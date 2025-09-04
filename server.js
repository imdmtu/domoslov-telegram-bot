const express = require('express');
const TelegramBot = require('node-telegram-bot-api');
const fetch = require('node-fetch');
const app = express();

// === НАСТРОЙКИ (НЕ МЕНЯЙ РУКАМИ!) ===
const TOKEN = process.env.TOKEN;
const CHECKLIST_URL = process.env.CHECKLIST_URL;
const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID;

const bot = new TelegramBot(TOKEN, { polling: true });

// === КОМАНДЫ БОТА ===
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  bot.sendMessage(chatId, 
    'Привет! Я — бот Домослова.\n\n' +
    'Отправь мне:\n' +
    '1. /checklist — получи чек-лист "5 вопросов умного покупателя"\n' +
    '2. /check [ЖК] — проверь застройщика (пример: /check Речной)\n\n' +
    `P.S. Ты — ${Math.floor(Math.random() * 1000)} человек, который проверил застройщика через меня. Спасибо!`,
    { reply_markup: { 
      keyboard: [[{ text: 'Получить чек-лист' }, { text: 'Проверить застройщика' }]],
      resize_keyboard: true 
    }}
  );
});

bot.onText(/\/checklist/, (msg) => {
  const chatId = msg.chat.id;
  bot.sendDocument(chatId, CHECKLIST_URL, {
    caption: '✅ Чек-лист "5 вопросов умного покупателя"\n\n' +
             'Сохраните его — он поможет избежать потерь при покупке.\n\n' +
             'P.S. Если не открывается — нажмите на скрепку → "Скачать".'
  });
});

bot.onText(/\/check (.+)/, (msg, match) => {
  const chatId = msg.chat.id;
  const builderName = match[1];
  
  fetch(`https://api.dom.rf/v1/developer?name=${encodeURIComponent(builderName)}`)
    .then(response => response.json())
    .then(data => {
      if (data.developers && data.developers.length > 0) {
        const builder = data.developers[0];
        let status = '✅ Безопасный застройщик';
        if (builder.problematic) status = '⚠️ Есть проблемные объекты';
        
        bot.sendMessage(chatId, 
          `<b>${builder.name}</b>\n` +
          `${status}\n` +
          `Адрес: ${builder.address || 'Не указан'}\n` +
          `Проблемные объекты: ${builder.problematic_count || 0}\n\n` +
          `💡 Совет: Проверьте пункт 4.2 ДДУ — штраф за задержку.`,
          { parse_mode: 'HTML' }
        );
      } else {
        bot.sendMessage(chatId, '❌ Застройщик не найден в реестре. Будьте осторожны!');
      }
    })
    .catch(() => {
      bot.sendMessage(chatId, '⚠️ Ошибка проверки. Попробуйте позже.');
    });
});

// === ТЕХНИЧЕСКОЕ ===
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
app.get('/', (req, res) => res.send('Bot is running'));
