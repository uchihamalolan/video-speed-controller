import { extension } from '../../utils/extension.js';
import { MESSAGE_TYPES } from '../../utils/messages.js';

document.addEventListener('DOMContentLoaded', () => {
  // Load settings and initialize speed controls
  loadSettingsAndInitialize().catch(() => setStatusMessage('Could not load settings.'));

  // Settings button event listener
  document.querySelector('#config').addEventListener('click', () => {
    extension.runtime.openOptionsPage().catch(() => setStatusMessage('Could not open settings.'));
  });

  // Power button toggle event listener
  document.querySelector('#disable').addEventListener('click', function () {
    // Toggle based on current state
    const isCurrentlyEnabled = !this.classList.contains('disabled');
    toggleEnabled(!isCurrentlyEnabled, settingsSavedReloadMessage);
  });

  async function toggleEnabled(enabled, callback) {
    try {
      await extension.storage.sync.set({ enabled });
      toggleEnabledUI(enabled);
      callback(enabled);
    } catch {
      setStatusMessage('Could not save settings.');
    }
  }

  function toggleEnabledUI(enabled) {
    const disableBtn = document.querySelector('#disable');
    disableBtn.classList.toggle('disabled', !enabled);

    // Update tooltip
    disableBtn.title = enabled ? 'Disable Extension' : 'Enable Extension';
  }

  function settingsSavedReloadMessage(enabled) {
    setStatusMessage(`${enabled ? 'Enabled' : 'Disabled'}. Reload page.`);
  }

  function setStatusMessage(str) {
    const status_element = document.querySelector('#status');
    status_element.classList.toggle('hide', false);
    status_element.innerText = str;
  }

  // Load settings and initialize UI
  async function loadSettingsAndInitialize() {
    const storage = await extension.storage.sync.get(null);
    toggleEnabledUI(storage.enabled !== false);
    // Find the step values from keyBindings
    let slowerStep = 0.1;
    let fasterStep = 0.1;
    let resetSpeed = 1.0;

    if (storage.keyBindings && Array.isArray(storage.keyBindings)) {
      const slowerBinding = storage.keyBindings.find((kb) => kb.action === 'slower');
      const fasterBinding = storage.keyBindings.find((kb) => kb.action === 'faster');
      const fastBinding = storage.keyBindings.find((kb) => kb.action === 'fast');

      if (slowerBinding && typeof slowerBinding.value === 'number') {
        slowerStep = slowerBinding.value;
      }
      if (fasterBinding && typeof fasterBinding.value === 'number') {
        fasterStep = fasterBinding.value;
      }
      if (fastBinding && typeof fastBinding.value === 'number') {
        resetSpeed = fastBinding.value;
      }
    }

    // Update the UI with dynamic values
    updateSpeedControlsUI(slowerStep, fasterStep, resetSpeed);

    // Initialize event listeners
    initializeSpeedControls();
  }

  function updateSpeedControlsUI(slowerStep, fasterStep, resetSpeed) {
    // Update decrease button
    const decreaseBtn = document.querySelector('#speed-decrease');
    if (decreaseBtn) {
      decreaseBtn.dataset.delta = -slowerStep;
      decreaseBtn.querySelector('span').textContent = `-${slowerStep}`;
    }

    // Update increase button
    const increaseBtn = document.querySelector('#speed-increase');
    if (increaseBtn) {
      increaseBtn.dataset.delta = fasterStep;
      increaseBtn.querySelector('span').textContent = `+${fasterStep}`;
    }

    // Update reset button
    const resetBtn = document.querySelector('#speed-reset');
    if (resetBtn) {
      resetBtn.textContent = resetSpeed.toString();
    }
  }

  // Speed Control Functions
  function initializeSpeedControls() {
    // Set up speed control button listeners
    document.querySelector('#speed-decrease').addEventListener('click', function () {
      const delta = parseFloat(this.dataset.delta);
      sendCommand(MESSAGE_TYPES.ADJUST_SPEED, { delta });
    });

    document.querySelector('#speed-increase').addEventListener('click', function () {
      const delta = parseFloat(this.dataset.delta);
      sendCommand(MESSAGE_TYPES.ADJUST_SPEED, { delta });
    });

    document.querySelector('#speed-reset').addEventListener('click', function () {
      // Set directly to preferred speed instead of toggling
      const preferredSpeed = parseFloat(this.textContent);
      sendCommand(MESSAGE_TYPES.SET_SPEED, { speed: preferredSpeed });
    });

    // Set up preset button listeners
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', function () {
        const speed = parseFloat(this.dataset.speed);
        sendCommand(MESSAGE_TYPES.SET_SPEED, { speed });
      });
    });
  }

  async function sendCommand(type, payload) {
    try {
      const [tab] = await extension.tabs.query({ active: true, currentWindow: true });
      if (typeof tab?.id !== 'number') {
        setStatusMessage('No active tab.');
        return;
      }
      await extension.tabs.sendMessage(tab.id, { type, payload });
    } catch {
      setStatusMessage('Allow site access and reload.');
    }
  }
});
