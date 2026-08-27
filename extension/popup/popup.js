/**
 * Amul Stock Alarm - Popup UI Controller
 */

document.addEventListener('DOMContentLoaded', async () => {
  // DOM Elements
  const productSelect = document.getElementById('productSelect');
  const customAliasGroup = document.getElementById('customAliasGroup');
  const customAliasInput = document.getElementById('customAliasInput');
  const pincodeInput = document.getElementById('pincodeInput');
  const intervalSelect = document.getElementById('intervalSelect');
  const soundAlarmToggle = document.getElementById('soundAlarmToggle');
  const desktopNotifToggle = document.getElementById('desktopNotifToggle');
  const autoOpenTabToggle = document.getElementById('autoOpenTabToggle');
  const testAlarmBtn = document.getElementById('testAlarmBtn');
  const testAlarmText = document.getElementById('testAlarmText');
  const checkNowBtn = document.getElementById('checkNowBtn');
  const checkNowText = document.getElementById('checkNowText');
  const buyNowLink = document.getElementById('buyNowLink');
  const statusBadge = document.getElementById('statusBadge');
  const statusText = document.getElementById('statusText');
  const lastCheckTime = document.getElementById('lastCheckTime');
  const checkMessage = document.getElementById('checkMessage');

  let isAlarmTesting = false;

  // Load existing state and settings
  const {
    settings = {},
    lastCheck = null,
    stockStatus = 'UNKNOWN'
  } = await chrome.storage.local.get(['settings', 'lastCheck', 'stockStatus']);

  // Populate UI with stored settings
  if (settings.pincode) pincodeInput.value = settings.pincode;
  if (settings.checkIntervalMinutes) intervalSelect.value = String(settings.checkIntervalMinutes);
  if (settings.soundAlarmEnabled !== undefined) soundAlarmToggle.checked = settings.soundAlarmEnabled;
  if (settings.desktopNotificationsEnabled !== undefined) desktopNotifToggle.checked = settings.desktopNotificationsEnabled;
  if (settings.autoOpenTabOnStock !== undefined) autoOpenTabToggle.checked = settings.autoOpenTabOnStock;

  if (settings.productAlias) {
    const existingOption = [...productSelect.options].find(o => o.value === settings.productAlias);
    if (existingOption) {
      productSelect.value = settings.productAlias;
    } else {
      productSelect.value = 'custom';
      customAliasGroup.classList.remove('hidden');
      customAliasInput.value = settings.productAlias;
    }
  }

  updateProductLink();
  renderStatus(stockStatus, lastCheck);

  // Event Listeners for Settings auto-save
  productSelect.addEventListener('change', () => {
    if (productSelect.value === 'custom') {
      customAliasGroup.classList.remove('hidden');
    } else {
      customAliasGroup.classList.add('hidden');
    }
    updateProductLink();
    saveSettings();
  });

  customAliasInput.addEventListener('input', () => {
    updateProductLink();
    saveSettings();
  });

  pincodeInput.addEventListener('input', () => {
    // Only allow numbers
    pincodeInput.value = pincodeInput.value.replace(/\D/g, '').slice(0, 6);
    saveSettings();
  });

  intervalSelect.addEventListener('change', saveSettings);
  soundAlarmToggle.addEventListener('change', saveSettings);
  desktopNotifToggle.addEventListener('change', saveSettings);
  autoOpenTabToggle.addEventListener('change', saveSettings);

  // Test Alarm Sound Button
  testAlarmBtn.addEventListener('click', async () => {
    if (!isAlarmTesting) {
      isAlarmTesting = true;
      testAlarmText.textContent = 'Stop Siren';
      testAlarmBtn.classList.add('btn-brand');
      testAlarmBtn.classList.remove('btn-secondary');

      chrome.runtime.sendMessage({
        action: 'TEST_ALARM',
        duration: 10,
        volume: 1.0
      });

      // Auto revert after 10s
      setTimeout(() => {
        if (isAlarmTesting) {
          isAlarmTesting = false;
          testAlarmText.textContent = 'Test Siren';
          testAlarmBtn.classList.remove('btn-brand');
          testAlarmBtn.classList.add('btn-secondary');
        }
      }, 10000);
    } else {
      isAlarmTesting = false;
      testAlarmText.textContent = 'Test Siren';
      testAlarmBtn.classList.remove('btn-brand');
      testAlarmBtn.classList.add('btn-secondary');
      chrome.runtime.sendMessage({ action: 'STOP_ALARM' });
    }
  });

  // Manual Check Now Button
  checkNowBtn.addEventListener('click', async () => {
    checkNowBtn.disabled = true;
    checkNowText.textContent = 'Checking...';
    checkMessage.textContent = 'Fetching current stock from Amul server...';

    try {
      const response = await chrome.runtime.sendMessage({ action: 'MANUAL_CHECK' });
      if (response) {
        const { result, status } = response;
        renderStatus(status, {
          timestamp: new Date().toISOString(),
          status,
          price: result.price,
          error: result.error,
          pincode: pincodeInput.value
        });
      }
    } catch (err) {
      checkMessage.textContent = `Check failed: ${err.message}`;
    } finally {
      checkNowBtn.disabled = false;
      checkNowText.textContent = 'Check Now';
    }
  });

  function getActiveProductAlias() {
    if (productSelect.value === 'custom') {
      let raw = customAliasInput.value.trim();
      if (raw.startsWith('http')) {
        const parts = raw.split('/product/');
        return parts.length > 1 ? parts[1].replace(/\/$/, '') : raw;
      }
      return raw || 'amul-high-protein-plain-lassi-200-ml-or-pack-of-30';
    }
    return productSelect.value;
  }

  function getActiveProductName() {
    const selectedOpt = productSelect.options[productSelect.selectedIndex];
    return selectedOpt ? (selectedOpt.getAttribute('data-name') || selectedOpt.text) : 'Amul Product';
  }

  function updateProductLink() {
    const alias = getActiveProductAlias();
    const targetUrl = `https://shop.amul.com/en/product/${alias}`;
    buyNowLink.href = targetUrl;
  }

  async function saveSettings() {
    const alias = getActiveProductAlias();
    const name = getActiveProductName();
    const currentSettings = {
      pincode: pincodeInput.value.trim(),
      productAlias: alias,
      productName: name,
      productUrl: `https://shop.amul.com/en/product/${alias}`,
      checkIntervalMinutes: parseFloat(intervalSelect.value) || 1,
      soundAlarmEnabled: soundAlarmToggle.checked,
      desktopNotificationsEnabled: desktopNotifToggle.checked,
      autoOpenTabOnStock: autoOpenTabToggle.checked,
      alarmVolume: 1.0,
      alarmDuration: 12
    };

    await chrome.runtime.sendMessage({
      action: 'UPDATE_SETTINGS',
      settings: currentSettings
    });
  }

  function renderStatus(status, lastCheckData) {
    statusBadge.className = 'status-pill';
    
    if (status === 'IN_STOCK') {
      statusBadge.classList.add('status-in-stock');
      statusText.textContent = 'IN STOCK!';
      checkMessage.textContent = '🎉 Product is currently AVAILABLE for purchase!';
    } else if (status === 'OUT_OF_STOCK') {
      statusBadge.classList.add('status-oos');
      statusText.textContent = 'Out of Stock';
      checkMessage.textContent = 'Waiting for restock. Background monitoring active.';
    } else {
      statusBadge.classList.add('status-unknown');
      statusText.textContent = 'Monitoring';
      checkMessage.textContent = 'Scheduled background checks running.';
    }

    if (lastCheckData && lastCheckData.timestamp) {
      const date = new Date(lastCheckData.timestamp);
      lastCheckTime.textContent = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      if (lastCheckData.error) {
        checkMessage.textContent = `Note: ${lastCheckData.error}`;
      }
    } else {
      lastCheckTime.textContent = 'Never';
    }
  }
});
