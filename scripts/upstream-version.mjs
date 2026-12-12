// Compare the Chrome snapshot to a stable release. The Safari package may
// have its own patch releases, so it isn't the baseline for this decision.
function parts(version) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error(`Expected a stable release version, got ${version}`);
  }
  return version.split('.').map(Number);
}

export function releaseKind(current, candidate) {
  const before = parts(current);
  const after = parts(candidate);
  for (const [index, kind] of ['major', 'minor', 'patch'].entries()) {
    if (after[index] > before[index]) return kind;
    if (after[index] < before[index]) return 'older';
  }
  return 'same';
}
