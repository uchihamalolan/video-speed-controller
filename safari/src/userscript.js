/* global GM */
import { popup, options } from 'vsc:pages';
import baseCSS from './styles/inject.css';
import { preferenceChanges, resolveRuntimeSettings } from './utils/runtime-settings.js';
import { MESSAGE_TYPES } from './utils/messages.js';

function dispatch(type, detail) {
  document.documentElement.dispatchEvent(new CustomEvent(type, { detail: JSON.stringify(detail) }));
}

// Keep debounced speed writes separate so a playing tab can't overwrite a
// newer shortcut or site-rule edit made in another tab.
async function readSettings() {
  const [settings, speed] = await Promise.all([
    GM.getValue('settings', {}),
    GM.getValue('lastSpeed', null),
  ]);
  return speed === null ? settings : { ...settings, lastSpeed: speed };
}

let onPreferences;
async function replaceSettings(data) {
  const before = await readSettings();
  const { lastSpeed, ...settings } = data;
  await GM.setValue('settings', settings);
  if (lastSpeed !== undefined) {
    await GM.setValue('lastSpeed', lastSpeed);
  }
  const changes = preferenceChanges(before, settings);
  if (changes) {
    onPreferences?.(changes);
    dispatch('VSC_STORAGE_CHANGED', changes);
  }
  if (settings.enabled === false) {
    dispatch('VSC_MESSAGE', { type: MESSAGE_TYPES.TEARDOWN });
  }
}

const sync = {
  async get(defaults) {
    return { ...defaults, ...(await readSettings()) };
  },
  async set(data) {
    const settings = await GM.getValue('settings', {});
    await replaceSettings({ ...settings, ...data });
  },
  async clear() {
    await replaceSettings({ lastSpeed: null });
  },
};

// The original pages each expect a fresh document. Scope selectors and event
// delegation to a closed shadow tree, keeping site rules out of the page DOM.
let panel;
function showPanel(page) {
  panel?.remove();
  const host = document.createElement('div');
  host.dataset.vscPanel = '';
  panel = host;
  const root = host.attachShadow({ mode: 'closed' });
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'Video Speed Controller');
  const style = document.createElement('style');
  style.textContent = `
    :host { all: initial; }
    dialog { padding: 0; border: 0; border-radius: 12px; max-width: 96vw;
      max-height: 90vh; width: ${page === popup ? '280px' : '720px'};
      box-shadow: 0 10px 40px #0004; }
    dialog::backdrop { background: #0004; }
    ${page.css}`;
  dialog.innerHTML = `<div class="page"><div class="body">${page.html}</div></div>`;
  root.append(style, dialog);
  document.documentElement.append(host);
  dialog.addEventListener('close', () => {
    host.remove();
    if (panel === host) {
      panel = null;
    }
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
    const link = event.target.closest('a[href^="#"]');
    if (link) {
      event.preventDefault();
      root.getElementById(link.hash.slice(1))?.scrollIntoView();
    }
  });

  const scopedDocument = {
    body: root.querySelector('.body'),
    createElement: document.createElement.bind(document),
    getElementById: root.getElementById.bind(root),
    querySelector: root.querySelector.bind(root),
    querySelectorAll: root.querySelectorAll.bind(root),
    addEventListener: root.addEventListener.bind(root),
  };
  const browser = {
    storage: { sync, onChanged: { addListener() {} } },
    runtime: { openOptionsPage: async () => showPanel(options) },
    tabs: {
      query: async () => [{ id: 1 }],
      sendMessage: async (_, command) => dispatch('VSC_MESSAGE', command),
    },
  };
  page.run({ open: window.open.bind(window) }, scopedDocument, { browser });
  dialog.showModal();
  root.dispatchEvent(new Event('DOMContentLoaded'));
}

async function start() {
  // Keep the shortcut available even when disabled so the user can re-enable.
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.isTrusted && event.altKey && event.shiftKey && event.code === 'KeyV') {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) {
          if (panel) {
            panel.remove();
            panel = null;
          } else {
            showPanel(popup);
          }
        }
      }
    },
    true
  );
  const settings = await readSettings();
  const runtime = resolveRuntimeSettings(settings, location.href, [
    ...(location.ancestorOrigins ?? []),
  ]);
  if (!runtime || window.VSC_controller) {
    return;
  }

  document.addEventListener(
    'contextmenu',
    (event) => {
      if (event.isTrusted && event.target.closest?.('vsc-controller')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        showPanel(popup);
      }
    },
    true
  );

  // Userscripts runs in an isolated world. Supply the runtime projection
  // directly, without granting the page access to GM storage.
  window.VSC = window.VSC || {};
  window.VSC.StorageManager = {
    isBridged: true,
    requestRuntimeSettings: async () => runtime,
    onChanged(callback) {
      onPreferences = callback;
    },
    async set({ lastSpeed }) {
      if (Number.isFinite(lastSpeed) && (await GM.getValue('settings', {})).rememberSpeed) {
        await GM.setValue('lastSpeed', lastSpeed);
      }
    },
  };
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(baseCSS);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  await import('./entries/inject-entry.js');
}

start().catch((error) => console.error('[VSC] Userscript startup failed', error));
