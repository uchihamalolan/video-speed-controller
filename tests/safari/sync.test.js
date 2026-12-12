import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fingerprint } from '../../scripts/sources.mjs';

// Two disposable directories: a synthetic Chrome history and a Safari checkout.
// No access to GitHub, the real sibling clone or the developer's Git identity.
function fixture(t) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vsc-sync-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const repo = path.join(temp, 'chrome');
  const cwd = path.join(temp, 'port');
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();
  fs.cpSync('upstream', repo, { recursive: true });
  fs.writeFileSync(path.join(repo, 'package.json'), '{"version":"1.0.0"}');
  git('init', '-q');
  const commit = () => {
    git('add', '.');
    git(
      '-c',
      'user.email=test@example.org',
      '-c',
      'user.name=Test',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-qm',
      'fixture'
    );
    return git('rev-parse', 'HEAD');
  };
  const baseline = commit();
  for (const file of [
    'upstream',
    'patches',
    'safari/src',
    'scripts/sync-upstream.mjs',
    'scripts/sources.mjs',
  ]) {
    fs.cpSync(file, path.join(cwd, file), { recursive: true });
  }
  const lock = path.join(cwd, 'upstream.lock.json');
  const snapshot = path.join(cwd, 'upstream');
  fs.writeFileSync(lock, JSON.stringify({ commit: baseline, sha256: fingerprint(snapshot) }));
  const sync = (...args) =>
    spawnSync(process.execPath, ['scripts/sync-upstream.mjs', '--repo', repo, ...args], {
      cwd,
      encoding: 'utf8',
    });
  return {
    repo,
    git,
    commit,
    sync,
    baseline,
    snapshot,
    pin: () => JSON.parse(fs.readFileSync(lock)),
  };
}

test('preview and sync a release, skipping unreleased changes and blocking rollbacks', (t) => {
  const f = fixture(t);
  const file = 'src/new-handler.js';
  fs.writeFileSync(path.join(f.repo, file), 'export const version = 1;');
  const release = f.commit();
  f.git('tag', 'v1.0.0');
  fs.appendFileSync(path.join(f.repo, file), '// unreleased');
  f.commit();
  const preview = f.sync('--check');
  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(f.pin().commit, f.baseline);
  assert.ok(!fs.existsSync(path.join(f.snapshot, file)));
  const update = f.sync();
  assert.equal(update.status, 0, update.stderr);
  assert.equal(f.pin().commit, release);
  assert.equal(fingerprint(f.snapshot), f.pin().sha256);
  assert.equal(fs.readFileSync(path.join(f.snapshot, file), 'utf8'), 'export const version = 1;');
  assert.equal(f.sync().status, 0);
  assert.match(f.sync('--ref', f.baseline).stderr, /Refusing a downgrade/);
  assert.equal(f.pin().commit, release);
});

test('a conflicting upstream edit or adapter name leaves both snapshot and pin intact', (t) => {
  const f = fixture(t);
  const pin = f.pin();
  const popup = path.join(f.repo, 'src/ui/popup/popup.js');
  const original = fs.readFileSync(popup);
  fs.writeFileSync(popup, '// redesigned popup');
  f.commit();
  const conflict = f.sync('--ref', 'HEAD');
  assert.notEqual(conflict.status, 0);
  assert.match(conflict.stderr, /popup\.js/);
  fs.writeFileSync(popup, original);
  fs.writeFileSync(path.join(f.repo, 'src/userscript.js'), '// upstream file');
  f.commit();
  assert.match(f.sync('--ref', 'HEAD').stderr, /conflicts with upstream/);
  assert.deepEqual(f.pin(), pin);
  assert.equal(fingerprint(f.snapshot), pin.sha256);
});

test('local changes to the snapshot are never overwritten', (t) => {
  const f = fixture(t);
  const file = path.join(f.snapshot, 'manifest.json');
  fs.writeFileSync(file, 'local edit');
  const result = f.sync();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Upstream snapshot changed/);
  assert.equal(fs.readFileSync(file, 'utf8'), 'local edit');
});
