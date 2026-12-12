// Send text across WebKit's isolated and page worlds so neither side needs
// access to JavaScript objects owned by the other world.
export function readDetail(event) {
  if (typeof event.detail !== 'string') {
    return null;
  }
  try {
    return JSON.parse(event.detail);
  } catch {
    return null;
  }
}
