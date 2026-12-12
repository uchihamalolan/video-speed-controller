import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const sourceDir = 'build/safari';

// Hash the file names as well as the bytes. A locally added file must also
// block a sync, even if it hasn't been staged or committed.
export function fingerprint(directory) {
  const hash = createHash('sha256');
  const files = fs.readdirSync(directory, { recursive: true }).sort();
  for (const file of files) {
    const name = path.join(directory, file);
    const stat = fs.lstatSync(name);
    if (stat.isDirectory()) continue;
    if (!stat.isFile()) throw new Error(`Expected a regular file at ${name}`);
    hash.update(JSON.stringify([file.split(path.sep).join('/'), stat.size]));
    hash.update(fs.readFileSync(name));
  }
  return hash.digest('hex');
}

export function verifyUpstream() {
  const pin = JSON.parse(fs.readFileSync('upstream.lock.json', 'utf8'));
  if (fingerprint('upstream') !== pin.sha256) {
    throw new Error(
      'Upstream snapshot changed. Keep edits in safari/ or patches/. See docs/upstream.md.'
    );
  }
  return pin;
}

// Only the generated tree is patched. A failed hunk stops the build, and
// new upstream files cannot silently replace a Safari adapter.
export function assemble(snapshot, output) {
  fs.cpSync(snapshot, output, { recursive: true });
  const patches = fs
    .readdirSync('patches')
    .filter((name) => name.endsWith('.patch'))
    .sort();
  for (const patch of patches) {
    execFileSync('git', ['apply', '--no-index', `--directory=${output}`, `patches/${patch}`], {
      stdio: 'inherit',
    });
  }
  fs.cpSync('safari/src', path.join(output, 'src'), {
    recursive: true,
    filter(source, destination) {
      if (fs.existsSync(destination) && !fs.statSync(source).isDirectory()) {
        throw new Error(`Safari file conflicts with upstream: ${source}`);
      }
      return true;
    },
  });
}

export function prepareSources() {
  verifyUpstream();
  fs.rmSync(sourceDir, { recursive: true, force: true });
  assemble('upstream', sourceDir);
}
