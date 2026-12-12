import { appendFileSync, readFileSync } from 'node:fs';
import { releaseKind } from './upstream-version.mjs';

const tag = process.argv[2];
if (!/^v\d+\.\d+\.\d+$/.test(tag)) throw new Error('Unexpected release tag');
const current = JSON.parse(readFileSync('upstream.lock.json', 'utf8')).version;
const kind = releaseKind(current, tag.slice(1));
const eligible =
  kind === 'minor' ||
  kind === 'major' ||
  (kind === 'patch' && process.env.INCLUDE_PATCH === 'true');
const summary =
  `Pinned v${current}, latest [${tag}](https://github.com/igrigorik/videospeed/releases/tag/${tag}) (${kind}). ` +
  (eligible ? 'Check for a sync PR.' : 'No automatic update.');
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
if (eligible) appendFileSync(process.env.GITHUB_OUTPUT, `tag=${tag}\n`);
