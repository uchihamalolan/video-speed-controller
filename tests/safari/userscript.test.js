import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';

const bundle = readFileSync('release/userscripts/Video Speed Controller.user.js', 'utf8');

async function until(condition, message) {
  const deadline = Date.now() + 4000;
  while (!condition()) {
    if (Date.now() > deadline) {
      assert.fail(message);
    }
    await wait(20);
  }
}

// Exercise the actual download with a new isolated world per navigation.
// Only the Userscripts storage map survives reload.
function openPage(t, storage) {
  const dom = new JSDOM('<main><video src="movie.mp4"></video></main>', {
    url: 'https://video.example/watch',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  t.after(() => window.close());
  const { document } = window;
  const video = document.querySelector('video');
  Object.defineProperty(video, 'readyState', { value: 4 });
  window.GM = {
    getValue: async (key, fallback) => structuredClone(storage.get(key) ?? fallback),
    setValue: async (key, value) => storage.set(key, structuredClone(value)),
  };
  document.adoptedStyleSheets = [];
  window.CSSStyleSheet.prototype.replaceSync ??= () => {};
  window.HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true;
  };

  // A synthetic DOM event cannot set isTrusted. Capture the real callback
  // and the closed panel for the test instead of rewriting the bundle.
  let shortcut;
  const listen = document.addEventListener.bind(document);
  document.addEventListener = (type, listener, options) => {
    if (type === 'keydown' && !shortcut) {
      shortcut = listener;
    }
    listen(type, listener, options);
  };
  let panel;
  const attach = window.Element.prototype.attachShadow;
  window.Element.prototype.attachShadow = function (options) {
    const shadow = attach.call(this, options);
    if (this.hasAttribute('data-vsc-panel')) {
      panel = shadow;
    }
    return shadow;
  };
  runInContext(bundle, dom.getInternalVMContext());
  return {
    video,
    document,
    control: (selector) => panel.querySelector(selector),
    togglePanel() {
      shortcut({
        code: 'KeyV',
        altKey: true,
        shiftKey: true,
        isTrusted: true,
        stopImmediatePropagation() {},
        preventDefault() {},
      });
    },
    key(code, target = video) {
      target.dispatchEvent(
        new window.KeyboardEvent('keydown', {
          code,
          key: code.slice(-1).toLowerCase(),
          bubbles: true,
          composed: true,
        })
      );
    },
  };
}

test('download attaches one overlay, handles shortcuts and routes popup presets', async (t) => {
  const page = openPage(t, new Map());
  await until(() => page.video.vsc, 'Missing controller');
  assert.equal(page.document.querySelectorAll('vsc-controller').length, 1);
  page.key('KeyD');
  assert.equal(page.video.playbackRate, 1.1);
  page.key('KeyR');
  assert.equal(page.video.playbackRate, 1);
  page.togglePanel();
  await until(() => page.control('#speed-reset').textContent === '1', 'Popup did not initialize');
  page.control('[data-speed="1.75"]').click();
  await until(() => page.video.playbackRate === 1.75, 'Preset not applied');
  page.control('#speed-decrease').click();
  await until(() => page.video.playbackRate === 1.65, 'Decrement not applied exactly once');
});

test('settings editor saves preferences and the next page restores remembered speed', async (t) => {
  const storage = new Map();
  const page = openPage(t, storage);
  await until(() => page.video.vsc, 'Missing controller');
  page.togglePanel();
  page.control('#config').click();
  await until(() => page.control('#shortcuts-container')?.children.length, 'Missing bindings');
  page.key('KeyD', page.control('#controllerCSS'));
  assert.equal(page.video.playbackRate, 1);
  page.control('#rememberSpeed').checked = true;
  page.control('#save').click();
  await until(() => storage.get('settings')?.rememberSpeed, 'Save did not persist');
  page.togglePanel();
  page.key('KeyD');
  await until(() => storage.get('lastSpeed') === 1.1, 'Speed write did not persist');
  const next = openPage(t, storage);
  await until(() => next.video.vsc, 'Missing controller after reload');
  assert.equal(next.video.playbackRate, 1.1);
});
