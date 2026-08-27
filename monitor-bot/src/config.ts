/**
 * @file config.ts
 * @brief Environment configuration loader for Amul Stock Monitor Bot.
 */

import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export interface AppConfig {
  pincode: string;
  productAlias: string;
  productName: string;
  productUrl: string;
  pollIntervalSeconds: number;
  telegramBotToken?: string;
  telegramChatId?: string;
  discordWebhookUrl?: string;
  enableTerminalBeep: boolean;
}

export function loadConfig(): AppConfig {
  const alias = process.env.PRODUCT_ALIAS || 'amul-high-protein-plain-lassi-200-ml-or-pack-of-30';
  const name = process.env.PRODUCT_NAME || 'Amul High Protein Plain Lassi, 200 mL (Pack of 30)';

  return {
    pincode: process.env.PINCODE || '',
    productAlias: alias,
    productName: name,
    productUrl: `https://shop.amul.com/en/product/${alias}`,
    pollIntervalSeconds: Math.max(15, parseInt(process.env.POLL_INTERVAL_SECONDS || '60', 10)),
    telegramBotToken: process.env.TELEGRAM_BOT_TOKEN?.trim() || undefined,
    telegramChatId: process.env.TELEGRAM_CHAT_ID?.trim() || undefined,
    discordWebhookUrl: process.env.DISCORD_WEBHOOK_URL?.trim() || undefined,
    enableTerminalBeep: process.env.ENABLE_TERMINAL_BEEP !== 'false'
  };
}
