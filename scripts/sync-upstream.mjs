import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { releaseKind } from './upstream-version.mjs';
import { assemble, fingerprint, verifyUpstream } from './sources.mjs';

const {
  values: { repo, ref, check },
} = parseArgs({
  options: {
    repo: { type: 'string', default: '../videospeed' },
    ref: { type: 'string' },
    check: { type: 'boolean', default: false },
  },
});

// Read committed objects only. Never check out a branch in the user's clone,
// copy its working tree, execute its scripts, or fetch from the network.
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();
const pin = verifyUpstream();
const resolve = (name) => git('rev-parse', '--verify', '--end-of-options', `${name}^{commit}`);
const current = resolve(pin.commit);

function latestRelease() {
  const tags = git('tag', '--sort=-version:refname', '--contains', current).split('\n');
  return tags.find((tag) => /^v\d+\.\d+\.\d+$/.test(tag)) ?? current;
}

function exportSnapshot(commit, directory) {
  const entries = git('ls-tree', '-r', '-z', commit, '--', 'manifest.json', 'src');
  for (const entry of entries.split('\0').filter(Boolean)) {
    const match = /^(100644|100755) blob ([a-f0-9]+)\t(manifest\.json|src\/[^\n]+)$/.exec(entry);
    if (!match || match[3].split('/').includes('..')) {
      throw new Error(`Unexpected upstream entry: ${entry}`);
    }
    const [, mode, oid, file] = match;
    const target = path.join(directory, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const bytes = execFileSync('git', ['-C', repo, 'cat-file', 'blob', oid], {
      maxBuffer: 16 * 1024 * 1024,
    });
    fs.writeFileSync(target, bytes, { flag: 'wx', mode: mode === '100755' ? 0o755 : 0o644 });
  }
}

function sync(temp) {
  const baseline = path.join(temp, 'baseline');
  exportSnapshot(current, baseline);
  if (fingerprint(baseline) !== pin.sha256) {
    throw new Error(`The local Chrome clone does not match the pinned snapshot at ${current}`);
  }

  const commit = resolve(ref ?? latestRelease());
  if (commit === current) {
    assemble(baseline, path.join(temp, 'preview'));
    console.log(`Verified upstream ${current}. No changes.`);
    return;
  }
  if (git('merge-base', current, commit) !== current) {
    throw new Error(
      `Refusing a downgrade or unrelated history. ${commit} must descend from ${current}.`
    );
  }

  const version = JSON.parse(git('show', `${commit}:package.json`)).version;
  const kind = releaseKind(pin.version, version);
  if (!ref && kind !== 'major' && kind !== 'minor') {
    console.log(
      `Skipping ${kind} release ${version}. Preview explicitly with --ref ${commit} --check.`
    );
    return;
  }
  console.log(`Changes from ${current} to ${commit}:\n${git('diff', '--stat', current, commit)}`);
  const candidate = path.join(temp, 'candidate');
  exportSnapshot(commit, candidate);
  assemble(candidate, path.join(temp, 'preview'));
  const next = { ...pin, commit, version, sha256: fingerprint(candidate) };
  if (check) {
    console.log('Safari patches applied cleanly. No files changed.');
    return;
  }

  // Only swap in a candidate after every patch and adapter passed preflight.
  const previous = path.join(temp, 'previous');
  fs.writeFileSync(path.join(temp, 'next.json'), JSON.stringify(next, null, 2) + '\n');
  fs.renameSync('upstream', previous);
  try {
    fs.renameSync(candidate, 'upstream');
    fs.renameSync(path.join(temp, 'next.json'), 'upstream.lock.json');
  } catch (error) {
    if (fs.existsSync('upstream')) fs.renameSync('upstream', candidate);
    fs.renameSync(previous, 'upstream');
    throw error;
  }
  console.log(`Updated to ${version} (${commit}). Review changes and run npm run verify.`);
}

fs.mkdirSync('build', { recursive: true });
const temp = fs.mkdtempSync('build/sync-');
try {
  sync(temp);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
