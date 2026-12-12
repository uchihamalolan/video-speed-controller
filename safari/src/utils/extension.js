// Safari exposes promise-based WebExtension methods on browser.
// Chromium and the upstream test harness also support the chrome namespace.
export const extension = globalThis.browser ?? globalThis.chrome;
