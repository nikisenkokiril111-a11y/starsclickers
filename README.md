# 💎 CRYPTO CLICKER — Telegram Mini App

A full-featured clicker game inside Telegram with upgrades, boosts, and Telegram Stars payments.

---

## 📁 Project Structure

```
telegram-clicker/
├── bot.js          ← Telegram Bot (Node.js)
├── index.html      ← Mini App entry point
├── style.css       ← Sci-fi neon gaming UI
├── script.js       ← Full game logic
├── package.json    ← Dependencies
└── README.md
```

---

## 🚀 Quick Start

### 1. Create Bot
1. Open [@BotFather](https://t.me/BotFather) in Telegram
2. Send `/newbot` and follow the steps
3. Copy your **BOT_TOKEN**

### 2. Deploy Mini App (Frontend)

**Vercel (recommended):**
```bash
npm install -g vercel
vercel deploy
# Copy the deployment URL
```

**Netlify:**
- Drop `index.html`, `style.css`, `script.js` into [app.netlify.com](https://app.netlify.com)
- Copy the deployment URL

### 3. Configure Bot Menu Button
In @BotFather:
```
/mybots → your bot → Bot Settings → Menu Button
→ Set URL: https://your-app.vercel.app
```

### 4. Run the Bot
```bash
# Install dependencies
npm install

# Set environment variables
export BOT_TOKEN="your_bot_token_here"
export MINI_APP_URL="https://your-app.vercel.app"

# Start bot
npm start
```

---

## 💳 Telegram Stars Payments

Stars payments work **out of the box** in Telegram. No provider token needed.

The bot uses `currency: "XTR"` and empty `provider_token` for Stars.

### Flow:
1. User taps item in Shop
2. Bot sends invoice (`sendInvoice`)
3. Telegram shows payment UI
4. Bot receives `successful_payment`
5. Bot activates boost for user

### Shop Items:
| Item | Stars | Effect |
|------|-------|--------|
| ⚡ x2 Click Boost | 5 ⭐ | Double clicks for 1h |
| 🤖 Auto-Farm 24h | 10 ⭐ | +50 coins/sec for 24h |
| 🚀 x5 Mega Boost | 20 ⭐ | 5× clicks for 2h |
| 🎁 Lucky Case | 15 ⭐ | Random reward |

---

## 🎮 Game Mechanics

### Upgrades (in-game coins):
- 👆 Click Power I — +1/click (max lvl 10)
- ⚡ Click Power II — +5/click (max lvl 5)
- 💥 Click Power III — +10/click (max lvl 3)
- 🤖 Auto Miner I — +1/sec (max lvl 5)
- 🏭 Auto Miner II — +5/sec (max lvl 5)
- ✨ x2 Multiplier — 2× passive (one-time)
- 🌟 x5 Multiplier — 5× passive (one-time)

### Prestige:
Reset at 1,000,000 coins for a permanent multiplier bonus.

---

## ⚙️ Environment Variables

| Variable | Description |
|----------|-------------|
| `BOT_TOKEN` | Your Telegram Bot token from @BotFather |
| `MINI_APP_URL` | Public URL where index.html is hosted |

---

## 🔮 Production Upgrade Path

For a real launch, add:
- **Database**: PostgreSQL / MongoDB for server-side save
- **Backend API**: Express.js / Fastify for state sync
- **Leaderboard**: Global ranking by totalCoins
- **WebSocket**: Real-time boost activation after Stars payment
- **Anti-cheat**: Server-side click validation

---

## 📄 License
MIT — free to use, modify, and deploy commercially.
