const BOT_TOKEN = process.env.BOT_TOKEN;
const WEB_APP_URL = "https://ye-komu.vercel.app";

async function tg(method: string, body: Record<string, unknown>) {
  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST" || !BOT_TOKEN) {
    return res.status(200).send("OK");
  }

  const update = req.body;

  // 1. Реакция на /start
  if (update.message?.text?.startsWith("/start")) {
    const chatId = update.message.chat.id;

    await tg("sendMessage", {
      chat_id: chatId,
      text: [
        "Вітаємо в «Є кому» 💙",
        "",
        "Допомагаємо подбати про літніх рідних у Житомирі, навіть коли ви далеко:",
        "• продукти, аптека та побутові справи;",
        "• допомога зі смартфоном чи «Дією»;",
        "• прогулянка та щира розмова.",
        "",
        "Кожен помічник проходить перевірку, а витрати ви відшкодовуєте лише після фото чека.",
        "",
        "Натисніть кнопку нижче, щоб оформити заявку 👇",
      ].join("\n"),
      reply_markup: {
        inline_keyboard: [
          [{ text: "💙 Відкрити «Є кому»", web_app: { url: WEB_APP_URL } }],
          [{ text: "Як це працює?", callback_data: "how_it_works" }],
        ],
      },
    });
  }

  // 2. Реакция на кнопку «Як це працює?»
  if (update.callback_query?.data === "how_it_works") {
    const { id, message } = update.callback_query;

    await tg("answerCallbackQuery", { callback_query_id: id });
    await tg("sendMessage", {
      chat_id: message.chat.id,
      text: [
        "Як працює «Є кому» за 4 кроки:",
        "",
        "1️⃣ Ви створюєте заявку та обираєте перевіреного помічника поруч із рідними.",
        "2️⃣ Помічник вирушає на місце і відмічає прибуття в додатку.",
        "3️⃣ Після покупок завантажує фото чека — ви бачите точну суму без прихованих доплат.",
        "4️⃣ Ви підтверджуєте чек і залишаєте відгук. У будь-який момент доступна кнопка SOS.",
      ].join("\n"),
      reply_markup: {
        inline_keyboard: [
          [{ text: "Створити першу заявку", web_app: { url: WEB_APP_URL } }],
        ],
      },
    });
  }

  return res.status(200).json({ ok: true });
}