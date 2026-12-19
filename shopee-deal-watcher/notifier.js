// Gửi thông báo qua Telegram (nếu cấu hình). Luôn in ra console.
async function notify(text, link) {
  console.log('[ALERT]', text, link || '');
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text: link ? `${text}\n${link}` : text }),
    });
  } catch (e) { console.error('Telegram lỗi:', e.message); }
}
module.exports = { notify };
