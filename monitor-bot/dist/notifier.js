"use strict";
/**
 * @file notifier.ts
 * @brief Multi-channel notification dispatcher (Telegram, Discord, Terminal Audio).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationService = void 0;
class NotificationService {
    config;
    constructor(config) {
        this.config = config;
    }
    /**
     * Dispatch stock alert to all configured channels
     */
    async notifyStockAvailable(result) {
        console.log('\n========================================');
        console.log('🚨 [AMUL ALERT] IN STOCK DETECTED!');
        console.log(`📦 Product: ${this.config.productName}`);
        console.log(`📍 Pincode: ${result.pincode}`);
        if (result.price)
            console.log(`💰 Price: ${result.price}`);
        console.log(`🔗 Link: ${this.config.productUrl}`);
        console.log('========================================\n');
        // 1. Terminal Audio Beep
        if (this.config.enableTerminalBeep) {
            this.playTerminalBeep();
        }
        // 2. Telegram Alert
        if (this.config.telegramBotToken && this.config.telegramChatId) {
            await this.sendTelegramAlert(result);
        }
        // 3. Discord Webhook
        if (this.config.discordWebhookUrl) {
            await this.sendDiscordAlert(result);
        }
    }
    playTerminalBeep() {
        // Play terminal ASCII bell sequence
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                process.stdout.write('\x07');
            }, i * 300);
        }
    }
    async sendTelegramAlert(result) {
        const text = `🚨 <b>AMUL PRODUCT IN STOCK!</b>

🥛 <b>${this.config.productName}</b>
📍 <b>Pincode:</b> ${result.pincode}
${result.price ? `💰 <b>Price:</b> ${result.price}\n` : ''}🕒 <b>Time:</b> ${result.checkedAt.toLocaleTimeString()}

🛒 <a href="${this.config.productUrl}"><b>Click Here to Buy Now on Amul Shop</b></a>`;
        const url = `https://api.telegram.org/bot${this.config.telegramBotToken}/sendMessage`;
        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: this.config.telegramChatId,
                    text,
                    parse_mode: 'HTML',
                    disable_web_page_preview: false
                })
            });
            if (!res.ok) {
                const body = await res.text();
                console.error('[Notifier] Telegram error response:', body);
            }
            else {
                console.log('[Notifier] Telegram alert sent successfully!');
            }
        }
        catch (err) {
            console.error('[Notifier] Failed to send Telegram alert:', err.message);
        }
    }
    async sendDiscordAlert(result) {
        const payload = {
            embeds: [
                {
                    title: '🚨 Amul Product IN STOCK!',
                    description: `**${this.config.productName}** is now available for delivery!`,
                    url: this.config.productUrl,
                    color: 0x10b981, // Emerald Green
                    fields: [
                        { name: 'Pincode', value: result.pincode, inline: true },
                        { name: 'Price', value: result.price || 'N/A', inline: true },
                        { name: 'Checked At', value: result.checkedAt.toLocaleTimeString(), inline: true }
                    ],
                    footer: {
                        text: 'Amul Stock Monitor Bot'
                    }
                }
            ]
        };
        try {
            const res = await fetch(this.config.discordWebhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                console.log('[Notifier] Discord webhook alert sent successfully!');
            }
            else {
                console.error('[Notifier] Discord webhook error status:', res.status);
            }
        }
        catch (err) {
            console.error('[Notifier] Failed to send Discord webhook:', err.message);
        }
    }
}
exports.NotificationService = NotificationService;
