/**
 * CRYPTO CLICKER — Telegram Bot
 * Node.js + node-telegram-bot-api
 * Handles: /start, shop, Telegram Stars payments
 */

const TelegramBot = require("node-telegram-bot-api");

const TOKEN = process.env.BOT_TOKEN || "8790410488:AAGQXQ_m-U2HZsfajDPLm2M601mHJXKZfYU";
const MINI_APP_URL = process.env.MINI_APP_URL || "https://your-app.vercel.app";

const bot = new TelegramBot(TOKEN, { polling: true });

// ─── Shop items (Telegram Stars) ────────────────────────────────────────────
const SHOP_ITEMS = {
  boost_x2: {
    id: "boost_x2",
    title: "⚡ x2 Boost",
    description: "Double your click power for 1 hour!",
    price: 5, // Stars
    payload: "boost_x2",
  },
  autofarm: {
    id: "autofarm",
    title: "🤖 Auto-Farm",
    description: "Earn coins automatically — 50 coins/sec for 24 hours!",
    price: 10,
    payload: "autofarm",
  },
  boost_x5: {
    id: "boost_x5",
    title: "🚀 x5 Mega Boost",
    description: "5× click power for 2 hours. Dominate the leaderboard!",
    price: 20,
    payload: "boost_x5",
  },
  lucky_case: {
    id: "lucky_case",
    title: "🎁 Lucky Case",
    description: "Random reward: coins, boosts or a rare multiplier!",
    price: 15,
    payload: "lucky_case",
  },
};

// ─── /start ──────────────────────────────────────────────────────────────────
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  const firstName = msg.from.first_name || "Player";

  bot.sendMessage(
    chatId,
    `👾 *Welcome to CRYPTO CLICKER*, ${firstName}!\n\n` +
      `🖱 Click to earn coins\n` +
      `⚡ Upgrade your power\n` +
      `🛒 Buy boosts with Telegram Stars\n\n` +
      `Ready to dominate the leaderboard?`,
    {
      parse_mode: "Markdown",
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: "🎮 Play Now",
              web_app: { url: MINI_APP_URL },
            },
          ],
          [
            { text: "🛒 Shop", callback_data: "shop" },
            { text: "📊 Stats", callback_data: "stats" },
          ],
        ],
      },
    }
  );
});

// ─── /shop command ───────────────────────────────────────────────────────────
bot.onText(/\/shop/, (msg) => sendShop(msg.chat.id));

// ─── Callback queries ─────────────────────────────────────────────────────────
bot.on("callback_query", async (query) => {
  const chatId = query.message.chat.id;
  const data = query.data;

  await bot.answerCallbackQuery(query.id);

  if (data === "shop") {
    sendShop(chatId);
  } else if (data === "stats") {
    bot.sendMessage(
      chatId,
      `📊 *Your Stats*\n\nOpen the game to view your full profile and ranking!`,
      {
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [
            [{ text: "🎮 Open Game", web_app: { url: MINI_APP_URL } }],
          ],
        },
      }
    );
  } else if (data.startsWith("buy_")) {
    const itemId = data.replace("buy_", "");
    sendInvoice(chatId, itemId);
  } else if (data === "back_shop") {
    sendShop(chatId);
  }
});

// ─── Send shop menu ───────────────────────────────────────────────────────────
function sendShop(chatId) {
  const keyboard = Object.values(SHOP_ITEMS).map((item) => [
    {
      text: `${item.title} — ⭐ ${item.price} Stars`,
      callback_data: `buy_${item.id}`,
    },
  ]);

  keyboard.push([{ text: "🎮 Open Game", web_app: { url: MINI_APP_URL } }]);

  bot.sendMessage(
    chatId,
    `🛒 *CRYPTO CLICKER SHOP*\n\nPurchase boosts using Telegram Stars to dominate!\n\n` +
      Object.values(SHOP_ITEMS)
        .map((i) => `${i.title}\n_${i.description}_\n⭐ ${i.price} Stars`)
        .join("\n\n"),
    {
      parse_mode: "Markdown",
      reply_markup: { inline_keyboard: keyboard },
    }
  );
}

// ─── Send invoice (Telegram Stars) ───────────────────────────────────────────
function sendInvoice(chatId, itemId) {
  const item = SHOP_ITEMS[itemId];
  if (!item) return;

  bot.sendInvoice(
    chatId,
    item.title,
    item.description,
    item.payload, // payload passed to successful_payment
    "", // provider_token — empty string for Stars
    "XTR", // currency code for Telegram Stars
    [{ label: item.title, amount: item.price }], // amount in Stars (integer)
    {
      photo_url: `${MINI_APP_URL}/shop-item.png`, // optional
      need_name: false,
      need_email: false,
      is_flexible: false,
    }
  );
}

// ─── Pre-checkout (must answer within 10s) ────────────────────────────────────
bot.on("pre_checkout_query", (query) => {
  bot.answerPreCheckoutQuery(query.id, true);
});

// ─── Successful payment → grant bonus ────────────────────────────────────────
bot.on("message", (msg) => {
  if (!msg.successful_payment) return;

  const chatId = msg.chat.id;
  const payload = msg.successful_payment.invoice_payload;
  const stars = msg.successful_payment.total_amount;

  let bonusText = "";

  switch (payload) {
    case "boost_x2":
      bonusText =
        "⚡ *x2 Boost activated!* Your clicks are doubled for 1 hour.";
      break;
    case "autofarm":
      bonusText =
        "🤖 *Auto-Farm activated!* You'll earn 50 coins/sec for 24 hours.";
      break;
    case "boost_x5":
      bonusText =
        "🚀 *x5 Mega Boost activated!* Your clicks are multiplied ×5 for 2 hours!";
      break;
    case "lucky_case":
      const rewards = [
        "💰 10,000 bonus coins",
        "⚡ x2 Boost for 30 minutes",
        "🚀 x3 Boost for 1 hour",
        "🤖 Auto-Farm for 12 hours",
        "💎 500 premium coins",
      ];
      const reward = rewards[Math.floor(Math.random() * rewards.length)];
      bonusText = `🎁 *Lucky Case opened!* You won: ${reward}`;
      break;
    default:
      bonusText = "✅ Purchase successful! Enjoy your bonus.";
  }

  // In production: persist bonus to DB, push to Mini App via WebSocket/webhook
  bot.sendMessage(
    chatId,
    `${bonusText}\n\n⭐ Spent: ${stars} Stars\n\nOpen the game to see your bonus!`,
    {
      parse_mode: "Markdown",
      reply_markup: {
        inline_keyboard: [
          [{ text: "🎮 Open Game", web_app: { url: MINI_APP_URL } }],
        ],
      },
    }
  );
});

// ─── Error handling ───────────────────────────────────────────────────────────
bot.on("polling_error", (err) => {
  console.error("Polling error:", err.message);
});

console.log("🤖 CRYPTO CLICKER Bot is running...");
console.log(`📱 Mini App URL: ${MINI_APP_URL}`);
