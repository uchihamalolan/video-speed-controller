import { sourceDir } from './sources.mjs';
import path from 'node:path';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(file, 'utf8');
const { version } = JSON.parse(await read('dist/manifest.json'));
const icon = await readFile('dist/assets/icons/icon48.png', 'base64');

// Bundle the same two extension pages, with their own document and API scope.
// No remote resources or runtime code evaluation are needed.
async function page(name) {
  const path = `dist/ui/${name}/${name}`;
  const body = (await read(`${path}.html`)).match(/<body>([\s\S]*?)<\/body>/i)?.[1];
  if (!body || (name === 'options' && !body.includes('../../assets/icons/icon48.png'))) {
    throw new Error(`Upstream ${name} markup changed. Review the userscript panel wrapper.`);
  }
  const html = body
    .replace('../../assets/icons/icon48.png', `data:image/png;base64,${icon}`)
    .replace('select Video Speed Controller.', 'select Userscripts.');
  const css = (await read(`${path}.css`))
    .replaceAll(':root', '.page')
    .replace(/^html\b/gm, '.page')
    .replace(/^body\b/gm, '.body');
  return `export const ${name} = {
    html: ${JSON.stringify(html)}, css: ${JSON.stringify(css)},
    run(window, document, globalThis) { ${await read(`${path}.js`)}\n }
  };`;
}

const pages = [await page('popup'), await page('options')].join('\n');
const header = `// ==UserScript==
// @name         Video Speed Controller
// @namespace    com.uchihamalolan.VideoSpeedController
// @version      ${version}
// @description  Control HTML5 video speed. Press Option-Shift-V for presets and settings.
// @match        http://*/*
// @match        https://*/*
// @exclude-match https://hangouts.google.com/*
// @exclude-match https://meet.google.com/*
// @run-at       document-end
// @inject-into  content
// @grant        GM.getValue
// @grant        GM.setValue
// ==/UserScript==

/* ${await read('LICENSE')} */`;

await build({
  absWorkingDir: path.resolve(sourceDir),
  entryPoints: ['src/userscript.js'],
  bundle: true,
  target: 'safari18',
  format: 'iife',
  banner: { js: header },
  outfile: path.resolve('release/userscripts/Video Speed Controller.user.js'),
  loader: { '.css': 'text' },
  plugins: [
    {
      name: 'userscript-pages',
      setup(builder) {
        builder.onResolve({ filter: /^vsc:pages$/ }, () => ({ path: 'pages', namespace: 'vsc' }));
        builder.onLoad({ filter: /.*/, namespace: 'vsc' }, () => ({ contents: pages }));
      },
    },
  ],
});
