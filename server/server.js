require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, '..')));

const recent = new Map();
app.post('/api/order', async (req, res) => {
  try {
    const { name, contact, type, topic, slides, deadline, details, website } = req.body || {};
    if (website) return res.json({ ok: true });
    const fields = [name, contact, type, topic, slides, deadline];
    if (fields.some(v => typeof v !== 'string' || !v.trim())) {
      return res.status(400).json({ error: 'Заполни все обязательные поля.' });
    }
    if (name.length > 60 || contact.length > 100 || topic.length > 160 || (details || '').length > 1000) {
      return res.status(400).json({ error: 'Некоторые поля слишком длинные.' });
    }
    const ip = req.ip;
    const now = Date.now();
    if (recent.has(ip) && now - recent.get(ip) < 20000) {
      return res.status(429).json({ error: 'Подожди немного перед следующей заявкой.' });
    }
    recent.set(ip, now);
    if (recent.size > 500) for (const [key, time] of recent) if (now - time > 60000) recent.delete(key);

    if (!BOT_TOKEN || !CHAT_ID) {
      console.error('Telegram is not configured: set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in .env');
      return res.status(503).json({ error: 'Приём заявок пока не настроен. Попробуй позже.' });
    }

    const safe = value => String(value || '—').replace(/[<>]/g, '').trim();
    const message = [
      '🟢 НОВАЯ ЗАЯВКА — SlideStudio',
      '',
      `👤 Имя: ${safe(name)}`,
      `📞 Контакт: ${safe(contact)}`,
      `📚 Тип: ${safe(type)}`,
      `📝 Тема: ${safe(topic)}`,
      `🔢 Слайды: ${safe(slides)}`,
      `⏳ Срок: ${safe(deadline)}`,
      `💬 Пожелания: ${safe(details)}`,
      '',
      `🕒 ${new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Kyiv' })}`
    ].join('\n');

    const tg = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: CHAT_ID, text: message })
    });
    const result = await tg.json();
    if (!tg.ok || !result.ok) {
      console.error('Telegram API rejected message:', result.description || tg.status);
      return res.status(502).json({ error: 'Telegram не принял заявку. Попробуй позже.' });
    }
    return res.json({ ok: true });
  } catch (error) {
    console.error('Order error:', error.message);
    return res.status(500).json({ error: 'Ошибка сервера. Попробуй позже.' });
  }
});

app.listen(PORT, () => console.log(`SlideStudio запущен: http://localhost:${PORT}`));