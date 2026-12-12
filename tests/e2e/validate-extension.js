#!/usr/bin/env node

/**
 * Extension validation script - checks extension files and structure
 * This runs without browser automation to verify extension is ready for E2E testing
 */

import { existsSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const extensionRoot = join(__dirname, '../../');

function validateExtension() {
  console.log('🔍 Validating Video Speed Controller Extension Structure\n');

  let passed = 0;
  let failed = 0;

  const test = (name, condition, details = '') => {
    if (condition) {
      console.log(`✅ ${name}`);
      passed++;
    } else {
      console.log(`❌ ${name}${details ? `: ${details}` : ''}`);
      failed++;
    }
  };

  // Check core files
  test('manifest.json exists', existsSync(join(extensionRoot, 'dist/manifest.json')));
  test('inject.css exists', existsSync(join(extensionRoot, 'dist/styles/inject.css')));

  // Check bundled files
  test('dist/content-bridge.js exists', existsSync(join(extensionRoot, 'dist/content-bridge.js')));
  test('dist/inject.js exists', existsSync(join(extensionRoot, 'dist/inject.js')));
  test('dist/background.js exists', existsSync(join(extensionRoot, 'dist/background.js')));
  test('dist/ui/popup/popup.js exists', existsSync(join(extensionRoot, 'dist/ui/popup/popup.js')));
  test(
    'dist/ui/options/options.js exists',
    existsSync(join(extensionRoot, 'dist/ui/options/options.js'))
  );

  // Check source structure (still needed for unit tests)
  test(
    'build/safari/src/content/inject.js exists',
    existsSync(join(extensionRoot, 'build/safari/src/content/inject.js'))
  );
  test(
    'build/safari/src/core/ directory exists',
    existsSync(join(extensionRoot, 'build/safari/src/core'))
  );
  test(
    'build/safari/src/utils/ directory exists',
    existsSync(join(extensionRoot, 'build/safari/src/utils'))
  );
  test(
    'build/safari/src/ui/ directory exists',
    existsSync(join(extensionRoot, 'build/safari/src/ui'))
  );

  // Check key modules
  test(
    'VideoController exists',
    existsSync(join(extensionRoot, 'build/safari/src/core/video-controller.js'))
  );
  test(
    'Settings module exists',
    existsSync(join(extensionRoot, 'build/safari/src/core/settings.js'))
  );
  test(
    'ActionHandler exists',
    existsSync(join(extensionRoot, 'build/safari/src/core/action-handler.js'))
  );
  test(
    'ShadowDOM manager exists',
    existsSync(join(extensionRoot, 'build/safari/src/ui/shadow-dom.js'))
  );

  // Validate manifest.json structure
  try {
    const manifest = JSON.parse(readFileSync(join(extensionRoot, 'dist/manifest.json'), 'utf8'));

    test('Manifest version is 3', manifest.manifest_version === 3);
    test(
      'Content scripts defined',
      manifest.content_scripts && manifest.content_scripts.length > 0
    );
    for (const [world, file] of [
      ['ISOLATED', 'content-bridge.js'],
      ['MAIN', 'inject.js'],
    ]) {
      test(
        `${file} runs in ${world}`,
        manifest.content_scripts.some(
          (script) => script.world === world && script.js.includes(file)
        )
      );
    }
    for (const file of [
      manifest.background.service_worker,
      manifest.action.default_popup,
      manifest.options_ui.page,
      ...Object.values(manifest.icons),
      ...Object.values(manifest.action.default_icon),
    ]) {
      test(`Manifest resource ${file} exists`, existsSync(join(extensionRoot, 'dist', file)));
    }
    test(
      'Required permissions present',
      manifest.permissions && manifest.permissions.includes('storage')
    );
    test(
      'Content script matches all sites',
      manifest.content_scripts[0].matches &&
        manifest.content_scripts[0].matches.includes('https://*/*')
    );
  } catch (error) {
    test('Manifest.json is valid JSON', false, error.message);
  }

  // Check main inject script
  try {
    const injectScript = readFileSync(
      join(extensionRoot, 'build/safari/src/content/inject.js'),
      'utf8'
    );

    test('Inject script exports VSC_controller', injectScript.includes('window.VSC_controller'));
    test('Inject script initializes extension', injectScript.includes('initialize'));
  } catch (error) {
    test('Inject script readable', false, error.message);
  }

  // Verify no references to deleted files
  try {
    const manifest = JSON.parse(readFileSync(join(extensionRoot, 'dist/manifest.json'), 'utf8'));
    const manifestStr = JSON.stringify(manifest);
    test('No reference to injector.js', !manifestStr.includes('injector.js'));
    test('No reference to module-loader.js', !manifestStr.includes('module-loader.js'));
  } catch (error) {
    test('Manifest clean of old files', false, error.message);
  }

  // Check for test files
  test('Unit tests exist', existsSync(join(extensionRoot, 'tests/unit')));
  test('Integration tests exist', existsSync(join(extensionRoot, 'tests/integration')));
  test('E2E tests exist', existsSync(join(extensionRoot, 'tests/e2e')));

  // Check package.json scripts
  try {
    const packageJson = JSON.parse(readFileSync(join(extensionRoot, 'package.json'), 'utf8'));

    test('Test scripts defined', packageJson.scripts && packageJson.scripts.test);
    test('E2E test script defined', packageJson.scripts && packageJson.scripts['test:e2e']);
    test('Type is module', packageJson.type === 'module');
  } catch (error) {
    test('Package.json is valid', false, error.message);
  }

  console.log('\n📊 Validation Summary');
  console.log('=====================');
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`📈 Success Rate: ${Math.round((passed / (passed + failed)) * 100)}%`);

  if (failed === 0) {
    console.log('\n🎉 Extension structure is valid and ready for testing!');
    console.log('In Safari > Settings > Developer > Add Temporary Extension, select dist/.');
  } else {
    console.log('\n⚠️ Please fix the failed validation items before testing.');
  }

  return failed === 0;
}

// Run validation
const isValid = validateExtension();
process.exit(isValid ? 0 : 1);
