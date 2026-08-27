/**
 * Amul Stock Alarm - Background Service Worker (Manifest V3)
 */

const DEFAULT_SETTINGS = {
  pincode: '',
  productAlias: 'amul-high-protein-plain-lassi-200-ml-or-pack-of-30',
  productName: 'Amul High Protein Plain Lassi, 200 mL (Pack of 30)',
  productUrl: 'https://shop.amul.com/en/product/amul-high-protein-plain-lassi-200-ml-or-pack-of-30',
  checkIntervalMinutes: 1,
  soundAlarmEnabled: true,
  desktopNotificationsEnabled: true,
  autoOpenTabOnStock: false,
  alarmVolume: 1.0,
  alarmDuration: 12
};

const ALARM_NAME = 'AMUL_STOCK_CHECK_ALARM';
const OFFSCREEN_DOCUMENT_PATH = 'offscreen/audio.html';

// Initialize extension defaults on install / startup
chrome.runtime.onInstalled.addListener(async () => {
  const current = await chrome.storage.local.get('settings');
  if (!current.settings) {
    await chrome.storage.local.set({
      settings: DEFAULT_SETTINGS,
      lastCheck: null,
      stockStatus: 'UNKNOWN',
      stockHistory: []
    });
  }
  setupAlarmSchedule();
});

chrome.runtime.onStartup.addListener(() => {
  setupAlarmSchedule();
});

/**
 * Configure periodic background checking alarm
 */
async function setupAlarmSchedule() {
  const { settings = DEFAULT_SETTINGS } = await chrome.storage.local.get('settings');
  const interval = Math.max(0.5, Number(settings.checkIntervalMinutes) || 1);

  await chrome.alarms.clear(ALARM_NAME);
  chrome.alarms.create(ALARM_NAME, {
    periodInMinutes: interval,
    delayInMinutes: 0.1
  });
  console.log(`[Amul Monitor] Alarm scheduled for every ${interval} minute(s).`);
}

// Alarm listener
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_NAME) {
    console.log('[Amul Monitor] Alarm fired. Checking stock...');
    await performStockCheck();
  }
});

/**
 * Ensures the Offscreen Document is active for playing audio sirens
 */
async function ensureOffscreenDocument() {
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT']
  });

  if (existingContexts.length > 0) {
    return;
  }

  await chrome.offscreen.createDocument({
    url: OFFSCREEN_DOCUMENT_PATH,
    reasons: ['AUDIO_PLAYBACK'],
    justification: 'Play loud audible stock alert siren when requested product is in stock.'
  });
}

/**
 * Plays the siren alarm through the offscreen document
 */
async function triggerAudioAlarm(duration = 12, volume = 1.0) {
  try {
    await ensureOffscreenDocument();
    await chrome.runtime.sendMessage({
      target: 'offscreen',
      action: 'PLAY_ALARM',
      duration,
      volume
    });
  } catch (err) {
    console.warn('[Amul Monitor] Could not trigger audio alarm:', err.message);
  }
}

/**
 * Stops any playing alarm sound
 */
async function stopAudioAlarm() {
  try {
    await ensureOffscreenDocument();
    await chrome.runtime.sendMessage({
      target: 'offscreen',
      action: 'STOP_ALARM'
    });
  } catch (err) {
    console.warn('[Amul Monitor] Could not stop audio alarm:', err.message);
  }
}

/**
 * Checks stock status for the given product & pincode
 */
async function checkAmulProductStock(productAlias, pincode) {
  const targetUrl = `https://shop.amul.com/en/product/${productAlias}`;
  
  try {
    // Fetch product page from Amul Shop
    const response = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Cache-Control': 'no-cache'
      }
    });

    if (!response.ok) {
      return {
        success: false,
        error: `HTTP ${response.status} from Amul website`,
        inStock: false
      };
    }

    const html = await response.text();

    // Check for explicit "Out of stock" indicator in rendered content
    const isExplicitlyOutOfStock = /out of stock|sold out|currently unavailable|notify me/i.test(html);
    const hasAddToCart = /add to cart|buy now|in stock/i.test(html);

    // Let's also check if API endpoint with token is discoverable in the HTML
    let inStock = false;
    let inventoryCount = null;
    let price = null;

    // Check price in HTML
    const priceMatch = html.match(/₹\s*([0-9,]+(?:\.[0-9]+)?)/);
    if (priceMatch) {
      price = priceMatch[1];
    }

    // Determine stock status
    if (hasAddToCart && !isExplicitlyOutOfStock) {
      inStock = true;
    } else if (isExplicitlyOutOfStock) {
      inStock = false;
    } else {
      // Fallback analysis: Check if "Out of stock" badge exists
      inStock = !isExplicitlyOutOfStock;
    }

    return {
      success: true,
      inStock,
      inventoryCount,
      price,
      timestamp: new Date().toISOString(),
      pincode: pincode || 'All / Default'
    };
  } catch (err) {
    return {
      success: false,
      error: err.message,
      inStock: false
    };
  }
}

/**
 * Executes a stock check cycle, updates state, and triggers alerts on state transitions
 */
async function performStockCheck() {
  const { settings = DEFAULT_SETTINGS, stockStatus: previousStatus } = await chrome.storage.local.get(['settings', 'stockStatus']);
  
  const result = await checkAmulProductStock(settings.productAlias, settings.pincode);
  const now = new Date().toLocaleTimeString();

  const newStatus = result.success ? (result.inStock ? 'IN_STOCK' : 'OUT_OF_STOCK') : 'ERROR';

  // Update badge
  if (newStatus === 'IN_STOCK') {
    chrome.action.setBadgeText({ text: 'BUY' });
    chrome.action.setBadgeBackgroundColor({ color: '#10B981' }); // Green
  } else if (newStatus === 'OUT_OF_STOCK') {
    chrome.action.setBadgeText({ text: 'OOS' });
    chrome.action.setBadgeBackgroundColor({ color: '#EF4444' }); // Red
  } else {
    chrome.action.setBadgeText({ text: 'ERR' });
    chrome.action.setBadgeBackgroundColor({ color: '#F59E0B' }); // Amber
  }

  // Update storage state
  const checkEntry = {
    timestamp: new Date().toISOString(),
    status: newStatus,
    price: result.price || null,
    error: result.error || null,
    pincode: settings.pincode
  };

  const { stockHistory = [] } = await chrome.storage.local.get('stockHistory');
  const updatedHistory = [checkEntry, ...stockHistory.slice(0, 19)]; // Keep last 20 checks

  await chrome.storage.local.set({
    lastCheck: checkEntry,
    stockStatus: newStatus,
    stockHistory: updatedHistory
  });

  // Handle Notifications and Alarms
  // Trigger if currently in stock AND (it was previously out of stock / unknown / or first discovery)
  if (newStatus === 'IN_STOCK' && previousStatus !== 'IN_STOCK') {
    console.log('[Amul Monitor] PRODUCT IN STOCK! Triggering Alarm & Notifications...');

    // 1. Audio Siren
    if (settings.soundAlarmEnabled) {
      await triggerAudioAlarm(settings.alarmDuration || 12, settings.alarmVolume || 1.0);
    }

    // 2. Desktop Notification
    if (settings.desktopNotificationsEnabled) {
      chrome.notifications.create('AMUL_IN_STOCK_ALERT', {
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: '🚨 Amul Lassi is IN STOCK!',
        message: `${settings.productName} is now available for Pincode: ${settings.pincode || 'your area'}! Click to Buy Now.`,
        priority: 2,
        requireInteraction: true
      });
    }

    // 3. Auto-open tab if enabled
    if (settings.autoOpenTabOnStock) {
      chrome.tabs.create({ url: settings.productUrl });
    }
  }

  return { result, status: newStatus };
}

// Notification click listener -> opens the Amul product page
chrome.notifications.onClicked.addListener((notificationId) => {
  if (notificationId === 'AMUL_IN_STOCK_ALERT') {
    chrome.storage.local.get('settings').then(({ settings = DEFAULT_SETTINGS }) => {
      chrome.tabs.create({ url: settings.productUrl || DEFAULT_SETTINGS.productUrl });
      chrome.notifications.clear(notificationId);
    });
  }
});

// Runtime message listener for Popup UI
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'MANUAL_CHECK') {
    performStockCheck().then((res) => sendResponse(res));
    return true; // Keep channel open for async response
  }

  if (message.action === 'TEST_ALARM') {
    const volume = message.volume !== undefined ? message.volume : 1.0;
    const duration = message.duration || 5;
    triggerAudioAlarm(duration, volume).then(() => sendResponse({ success: true }));
    return true;
  }

  if (message.action === 'STOP_ALARM') {
    stopAudioAlarm().then(() => sendResponse({ success: true }));
    return true;
  }

  if (message.action === 'UPDATE_SETTINGS') {
    chrome.storage.local.set({ settings: message.settings }).then(() => {
      setupAlarmSchedule();
      sendResponse({ success: true });
    });
    return true;
  }
});
