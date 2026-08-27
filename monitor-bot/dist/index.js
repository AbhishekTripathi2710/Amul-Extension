"use strict";
/**
 * @file index.ts
 * @brief Amul Stock Monitor Bot daemon entry point.
 */
Object.defineProperty(exports, "__esModule", { value: true });
const config_js_1 = require("./config.js");
const amulClient_js_1 = require("./amulClient.js");
const notifier_js_1 = require("./notifier.js");
async function main() {
    const config = (0, config_js_1.loadConfig)();
    const notifier = new notifier_js_1.NotificationService(config);
    console.log('====================================================');
    console.log('🥛 AMUL HIGH PROTEIN STOCK MONITOR DAEMON');
    console.log('====================================================');
    console.log(`📦 Product:   ${config.productName}`);
    console.log(`📍 Pincode:   ${config.pincode || 'Default / All'}`);
    console.log(`⏱️ Interval:  Every ${config.pollIntervalSeconds} seconds`);
    console.log(`🔔 Telegram:  ${config.telegramBotToken ? 'Enabled ✅' : 'Disabled ❌'}`);
    console.log(`🔔 Discord:   ${config.discordWebhookUrl ? 'Enabled ✅' : 'Disabled ❌'}`);
    console.log(`🔊 Beep Sound:${config.enableTerminalBeep ? 'Enabled ✅' : 'Disabled ❌'}`);
    console.log(`🔗 Target:    ${config.productUrl}`);
    console.log('====================================================\n');
    let previousStatus = 'UNKNOWN';
    let checkCount = 0;
    const runCycle = async () => {
        checkCount++;
        const timestamp = new Date().toLocaleTimeString();
        try {
            const result = await (0, amulClient_js_1.checkAmulStock)(config.productAlias, config.pincode);
            if (result.success) {
                const currentStatus = result.inStock ? 'IN_STOCK' : 'OUT_OF_STOCK';
                if (result.inStock) {
                    console.log(`[${timestamp}] [#${checkCount}] 🟢 IN STOCK! Price: ${result.price || 'N/A'}`);
                    // Trigger notification if state flipped to in stock or first cycle
                    if (previousStatus !== 'IN_STOCK') {
                        await notifier.notifyStockAvailable(result);
                    }
                }
                else {
                    console.log(`[${timestamp}] [#${checkCount}] 🔴 Out of stock. Monitoring...`);
                }
                previousStatus = currentStatus;
            }
            else {
                console.warn(`[${timestamp}] [#${checkCount}] ⚠️ Check error: ${result.error}`);
            }
        }
        catch (err) {
            console.error(`[${timestamp}] [#${checkCount}] ❌ Unexpected error:`, err.message);
        }
    };
    // Run first check immediately
    await runCycle();
    // Schedule recurring checks
    setInterval(runCycle, config.pollIntervalSeconds * 1000);
}
main().catch((err) => {
    console.error('Fatal error in monitor bot:', err);
    process.exit(1);
});
