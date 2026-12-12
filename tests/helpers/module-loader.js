/**
 * Test module loader - loads all common dependencies for unit tests
 * This avoids the need for long import lists in individual test files
 */

/**
 * Load all core modules required for most tests
 * This mimics the global module loading pattern used in the extension
 */
export async function loadCoreModules() {
  // Core utilities (order matters due to dependencies)
  await import('../../build/safari/src/utils/constants.js');
  await import('../../build/safari/src/utils/logger.js');
  await import('../../build/safari/src/utils/dom-utils.js');
  // Speed arbitration decision core — constructed by EventManager and
  // VideoController, so must be registered before either is instantiated.
  await import('../../build/safari/src/core/arbiter.js');
  await import('../../build/safari/src/core/intent-classifier.js');
  await import('../../build/safari/src/core/speed-arbitration.js');
  await import('../../build/safari/src/core/controller-visibility.js');

  await import('../../build/safari/src/utils/event-manager.js');

  // Storage and settings
  await import('../../build/safari/src/core/storage-manager.js');
  await import('../../build/safari/src/core/settings.js');

  // State management
  await import('../../build/safari/src/core/state-manager.js');

  // Site handlers
  await import('../../build/safari/src/site-handlers/base-handler.js');
  await import('../../build/safari/src/site-handlers/netflix-handler.js');
  await import('../../build/safari/src/site-handlers/youtube-handler.js');
  await import('../../build/safari/src/site-handlers/facebook-handler.js');
  await import('../../build/safari/src/site-handlers/amazon-handler.js');
  await import('../../build/safari/src/site-handlers/apple-handler.js');
  await import('../../build/safari/src/site-handlers/dailymotion-handler.js');
  await import('../../build/safari/src/site-handlers/instagram-handler.js');
  await import('../../build/safari/src/site-handlers/frame-handler.js');
  await import('../../build/safari/src/site-handlers/index.js');

  // Core controllers
  await import('../../build/safari/src/core/action-handler.js');
  await import('../../build/safari/src/core/video-controller.js');

  // UI components
  await import('../../build/safari/src/ui/controls.js');
  await import('../../build/safari/src/ui/drag-handler.js');
  await import('../../build/safari/src/ui/shadow-dom.js');
  await import('../../build/safari/src/ui/vsc-controller-element.js');

  // Observers
  await import('../../build/safari/src/observers/mutation-observer.js');
  await import('../../build/safari/src/observers/media-observer.js');
}

/**
 * Load injection script modules (includes core modules + inject.js)
 */
export async function loadInjectModules() {
  await loadCoreModules();
  await import('../../build/safari/src/content/inject.js');
}

/**
 * Load minimal modules for lightweight tests
 */
export async function loadMinimalModules() {
  await import('../../build/safari/src/utils/constants.js');
  await import('../../build/safari/src/utils/logger.js');
  await import('../../build/safari/src/core/storage-manager.js');
  await import('../../build/safari/src/core/settings.js');
}
