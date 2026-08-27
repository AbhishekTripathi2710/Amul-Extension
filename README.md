# 🥛 Amul High Protein Lassi & Products Stock Alarm System

A unified stock monitoring and instant alarm system for **Amul High Protein Plain Lassi (Pack of 30)** and other high-protein products on `shop.amul.com`.

---

## 📦 What's Included

```
Amul Extension/
├── extension/             # 🌐 Chrome Extension (Manifest V3) with Siren Alarm & Notifications
│   ├── manifest.json
│   ├── background.js      # Background scheduler & stock evaluator
│   ├── offscreen/         # Web Audio API Siren / Alarm Buzzer Engine
│   ├── popup/             # Modern Glassmorphic Dark UI (Pincode, Interval, Test Siren)
│   └── icons/             # App icons
│
├── monitor-bot/           # 🤖 Standalone 24/7 Monitor Daemon (TypeScript/Node.js)
│   ├── src/
│   │   ├── index.ts       # Daemon loop
│   │   ├── amulClient.ts  # Inventory scraper / API client
│   │   ├── notifier.ts    # Telegram, Discord & Audio dispatcher
│   │   └── config.ts      # .env loader
│   ├── .env.example
│   └── package.json
│
└── README.md
```

---

## 🚀 Option 1: Chrome Extension (Loud Audio Siren & Desktop Alert)

The Chrome Extension runs directly in your browser. When your chosen Amul product comes in stock for your pincode, it plays a **loud emergency siren alarm** and displays a **desktop push notification with a "Buy Now" button**.

### 🛠️ Installation Steps (Takes 30 seconds):
1. Open Google Chrome.
2. Navigate to `chrome://extensions/` in the URL bar.
3. Toggle on **"Developer mode"** in the top-right corner.
4. Click the **"Load unpacked"** button in the top-left corner.
5. Select the **`extension`** folder:
   ```
   c:\Users\Abhishek Tripathi\Desktop\Amul Extension\extension
   ```
6. The **Amul Stock Alarm** extension is now installed! Pin it to your Chrome toolbar.

### ⚙️ How to Use:
1. Click on the Amul Extension icon in your Chrome toolbar.
2. Select your desired product (default: *High Protein Plain Lassi 200ml x 30*).
3. Enter your **6-digit Delivery Pincode** (e.g. `110001`, `400001`, `560001`).
4. Choose your preferred check interval (e.g. **Every 1 min**).
5. Click **"Test Siren"** to test the alarm volume on your speakers.
6. Click **"Check Now"** to verify stock immediately.

---

## 🤖 Option 2: Standalone 24/7 Background Bot (Telegram & Discord)

If you want continuous 24/7 monitoring even when Chrome is closed, run the standalone daemon. It sends instant **Telegram push notifications** to your phone.

### 🛠️ Setup:
1. Navigate to the `monitor-bot` directory:
   ```powershell
   cd "c:\Users\Abhishek Tripathi\Desktop\Amul Extension\monitor-bot"
   ```
2. Configure your `.env` file:
   ```ini
   PINCODE=110001
   POLL_INTERVAL_SECONDS=60
   ENABLE_TERMINAL_BEEP=true

   # Optional: Telegram Alerts to your phone
   TELEGRAM_BOT_TOKEN=your_bot_token_here
   TELEGRAM_CHAT_ID=your_chat_id_here
   ```
3. Run the monitor bot:
   ```powershell
   npm start
   ```

### 📱 Getting Telegram Bot Token & Chat ID (Free):
1. Open Telegram and search for `@BotFather`.
2. Send `/newbot`, choose a name and username to receive your `TELEGRAM_BOT_TOKEN`.
3. Search for `@userinfobot` on Telegram and click Start to get your `TELEGRAM_CHAT_ID`.
4. Add these into `.env` to receive phone notifications whenever stock is found!

---

## 🎯 Supported Products Preset
- 🥛 **Amul High Protein Plain Lassi** (200 mL x 30)
- 🫐 **Amul High Protein Blueberry Lassi** (200 mL x 30)
- 🌹 **Amul High Protein Rose Lassi** (200 mL x 30)
- 🧈 **Amul High Protein Buttermilk** (200 mL x 30)
- 🥛 **Amul High Protein Milk** (250 mL x 30)
- ⚡ **Amul Whey Protein 32g** (Pack of 30)
- ✏️ **Custom Product:** Enter any Amul product URL / alias directly!
