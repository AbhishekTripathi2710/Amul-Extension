/**
 * Amul Stock Alarm - Web Audio API Siren Engine
 * Runs inside the Chrome Extension Offscreen Document (Manifest V3)
 */

let audioCtx = null;
let isPlaying = false;
let stopTimer = null;
let currentNodes = [];

function initAudioContext() {
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

/**
 * Plays a loud, alternating dual-tone emergency siren / chime
 * @param {number} durationSeconds - How long the alarm should play in seconds
 * @param {number} volume - Volume multiplier from 0.0 to 1.0 (default: 1.0)
 */
function startAlarmSound(durationSeconds = 12, volume = 1.0) {
  stopAlarmSound();
  initAudioContext();

  isPlaying = true;
  const now = audioCtx.currentTime;
  const masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(Math.min(1.0, Math.max(0.1, volume)), now);
  masterGain.connect(audioCtx.destination);

  // High-frequency siren oscillator
  const osc = audioCtx.createOscillator();
  const oscGain = audioCtx.createGain();
  osc.type = 'triangle'; // Crisp, non-harsh tone

  // Rapid pitch oscillation between 650Hz and 1050Hz (standard emergency alert chime)
  const cycleTime = 0.35; // seconds per pitch cycle
  const cycles = Math.ceil(durationSeconds / cycleTime);

  for (let i = 0; i < cycles; i++) {
    const startTime = now + i * cycleTime;
    osc.frequency.setValueAtTime(650, startTime);
    osc.frequency.exponentialRampToValueAtTime(1050, startTime + cycleTime * 0.5);
    osc.frequency.exponentialRampToValueAtTime(650, startTime + cycleTime);

    // Pulsing volume envelope
    oscGain.gain.setValueAtTime(0.8, startTime);
    oscGain.gain.exponentialRampToValueAtTime(1.0, startTime + cycleTime * 0.5);
    oscGain.gain.setValueAtTime(0.8, startTime + cycleTime);
  }

  osc.connect(oscGain);
  oscGain.connect(masterGain);

  osc.start(now);
  osc.stop(now + durationSeconds);

  currentNodes.push(osc, oscGain, masterGain);

  // Auto-reset state when audio finishes
  stopTimer = setTimeout(() => {
    stopAlarmSound();
  }, durationSeconds * 1000);
}

/**
 * Stops any currently active alarm sound
 */
function stopAlarmSound() {
  if (stopTimer) {
    clearTimeout(stopTimer);
    stopTimer = null;
  }
  currentNodes.forEach(node => {
    try {
      if (node.stop) node.stop();
      if (node.disconnect) node.disconnect();
    } catch (e) {
      // Ignored
    }
  });
  currentNodes = [];
  isPlaying = false;
}

// Chrome message listener for offscreen document
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.target !== 'offscreen') return;

  if (message.action === 'PLAY_ALARM') {
    const duration = message.duration || 12;
    const volume = message.volume !== undefined ? message.volume : 1.0;
    startAlarmSound(duration, volume);
    sendResponse({ success: true, isPlaying: true });
  } else if (message.action === 'STOP_ALARM') {
    stopAlarmSound();
    sendResponse({ success: true, isPlaying: false });
  }
  return true;
});
