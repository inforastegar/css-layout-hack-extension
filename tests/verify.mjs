#!/usr/bin/env node
/**
 * Automated verification suite for CSS Layout Hack v3.0.0
 * Tests: Manifest V3, Permissions, Security hygiene, Config sanitization,
 * CSS performance/safety, i18n parity, asset existence, and syntax validity.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.message}`);
    failed++;
  }
}

console.log('\nCSS Layout Hack — Automated Verification Suite\n');

// 1. Manifest & Assets
test('manifest.json is valid MV3 with least-privilege permissions & strict CSP', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.version, '3.0.0');
  assert.ok(
    typeof manifest.description === 'string' && manifest.description.length > 0 && manifest.description.length <= 132,
    `Manifest description must be <= 132 chars (got ${manifest.description?.length})`
  );
  assert.deepEqual([...manifest.permissions].sort(), ['activeTab', 'scripting', 'storage']);
  assert.equal(manifest.host_permissions, undefined, 'Must not request broad host_permissions');
  assert.ok(manifest.content_security_policy?.extension_pages?.includes("script-src 'self'"));
  assert.ok(manifest.content_security_policy?.extension_pages?.includes("object-src 'none'"));
  assert.ok(manifest.content_security_policy?.extension_pages?.includes("style-src 'self'"));
  assert.ok(manifest.commands?.['toggle-layout-hack']);

  for (const iconPath of Object.values(manifest.icons)) {
    assert.ok(fs.existsSync(path.join(ROOT, iconPath)), `Missing icon: ${iconPath}`);
  }
  assert.ok(fs.existsSync(path.join(ROOT, manifest.background.service_worker)));
  assert.ok(fs.existsSync(path.join(ROOT, manifest.action.default_popup)));
});

test('All local Vazirmatn font assets exist and legacy broken files are removed', () => {
  for (const font of ['Vazirmatn-Medium.woff2', 'Vazirmatn-Bold.woff2', 'Vazirmatn-Black.woff2']) {
    const full = path.join(ROOT, 'assets', 'fonts', font);
    assert.ok(fs.existsSync(full), `Missing font: ${font}`);
    assert.ok(fs.statSync(full).size > 20000, `Font looks truncated: ${font}`);
  }
  assert.ok(!fs.existsSync(path.join(ROOT, '.DS_Store')), '.DS_Store must be removed');
  assert.ok(!fs.existsSync(path.join(ROOT, 'assets', '.DS_Store')), 'assets/.DS_Store must be removed');
  assert.ok(!fs.existsSync(path.join(ROOT, 'assets', 'script')), 'Legacy assets/script must be removed');
  assert.ok(!fs.existsSync(path.join(ROOT, 'assets', 'style')), 'Legacy assets/style must be removed');
});

// 2. JavaScript Syntax Check
test('All JS source files parse cleanly without syntax errors', () => {
  for (const rel of ['lib/config.js', 'background.js', 'content.js', 'popup.js']) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    new vm.Script(code, { filename: rel });
  }
});

// 3. Config & Sanitization
const Config = require(path.join(ROOT, 'lib', 'config.js'));

test('Settings normalizer strictly sanitizes malicious & out-of-range inputs', () => {
  const dirty = Config.normalizeSettings({
    mode: 'depth; } body { background: url(https://evil.test) }',
    outlineWidth: '999; background: red',
    fillOpacity: -50,
    hoverInspector: 'true',
    showZIndex: 1,
    detectOverflow: null,
    uiTheme: 'matrix',
    uiLang: 'xx'
  });

  assert.equal(dirty.mode, 'depth');
  assert.equal(dirty.outlineWidth, 1);
  assert.equal(dirty.fillOpacity, 0);
  assert.equal(dirty.hoverInspector, true);
  assert.equal(dirty.showZIndex, true);
  assert.equal(dirty.detectOverflow, false);
  assert.equal(dirty.uiTheme, 'system');
  assert.equal(dirty.uiLang, 'fa');

  const clamped = Config.normalizeSettings({
    mode: 'semantic',
    outlineWidth: 2.4,
    fillOpacity: 42
  });
  assert.equal(clamped.mode, 'semantic');
  assert.equal(clamped.outlineWidth, 2.5);
  assert.equal(clamped.fillOpacity, 25);
});

test('URL inspection safely blocks restricted protocols and extension stores', () => {
  assert.equal(Config.isInspectableUrl('https://ravacrm.ir'), true);
  assert.equal(Config.isInspectableUrl('http://localhost:3000/dashboard'), true);
  assert.equal(Config.isInspectableUrl('file:///Users/test/index.html'), true);

  assert.equal(Config.isInspectableUrl('chrome://extensions'), false);
  assert.equal(Config.isInspectableUrl('chrome-extension://abcdef/popup.html'), false);
  assert.equal(Config.isInspectableUrl('edge://settings'), false);
  assert.equal(Config.isInspectableUrl('about:blank'), false);
  assert.equal(Config.isInspectableUrl('javascript:alert(1)'), false);
  assert.equal(Config.isInspectableUrl('https://chromewebstore.google.com/detail/xyz'), false);
  assert.equal(Config.isInspectableUrl('https://chrome.google.com/webstore/category/extensions'), false);
  assert.equal(Config.isInspectableUrl(''), false);
  assert.equal(Config.isInspectableUrl(null), false);
});

test('Generated CSS avoids exponential universal descendant selectors and text color mutation', () => {
  for (const mode of Config.VALID_MODES) {
    const css = Config.buildLayoutCss({ mode, outlineWidth: 2, fillOpacity: 15 });
    assert.ok(!css.includes('* * *'), `Must not emit slow universal descendant selectors in ${mode} mode`);
    assert.ok(!/[^-]color\s*:/i.test(css), `Must not override page text color in ${mode} mode`);
    assert.ok(css.includes('#clh-overlay-root { outline: none !important;'), 'Must exclude own overlay host');
    assert.ok(css.includes('outline-offset: -2px !important;'), 'Must use inward outline-offset');
    if (mode === 'wireframe') {
      assert.ok(!css.includes('background-color: rgba('), 'Wireframe mode must not tint backgrounds');
    }
  }
});

// 4. Static Security Audit
test('Security hygiene: zero innerHTML, eval, inline styles, remote URLs in code, and safe target=_blank', () => {
  const jsFiles = ['lib/config.js', 'background.js', 'content.js', 'popup.js'];
  for (const rel of jsFiles) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!/\.innerHTML\b/.test(src), `Forbidden innerHTML in ${rel}`);
    assert.ok(!/\.outerHTML\b/.test(src), `Forbidden outerHTML in ${rel}`);
    assert.ok(!/insertAdjacentHTML\b/.test(src), `Forbidden insertAdjacentHTML in ${rel}`);
    assert.ok(!/\beval\s*\(/.test(src), `Forbidden eval() in ${rel}`);
    assert.ok(!/\bnew\s+Function\s*\(/.test(src), `Forbidden new Function() in ${rel}`);
    assert.ok(!/document\.write\s*\(/.test(src), `Forbidden document.write() in ${rel}`);
    assert.ok(!/https?:\/\/fonts\.googleapis\.com/i.test(src), `No remote Google Fonts CDN in ${rel}`);
  }

  const bgSrc = fs.readFileSync(path.join(ROOT, 'background.js'), 'utf8');
  assert.ok(!/chrome\.tabs\.create\s*\(/.test(bgSrc), 'background.js must not open unsolicited tabs');
  assert.ok(bgSrc.includes('sender.id !== chrome.runtime.id'), 'background.js must verify sender.id');

  const contentSrc = fs.readFileSync(path.join(ROOT, 'content.js'), 'utf8');
  assert.ok(contentSrc.includes("attachShadow({ mode: 'closed' })"), 'content.js must use closed Shadow DOM');
  assert.ok(contentSrc.includes('sender.id !== chrome.runtime.id'), 'content.js must verify sender.id');

  const html = fs.readFileSync(path.join(ROOT, 'popup.html'), 'utf8');
  assert.ok(!/\sstyle\s*=/i.test(html), 'popup.html must not contain inline style attributes (strict CSP)');
  assert.ok(!/\son[a-z]+\s*=/i.test(html), 'popup.html must not contain inline event handlers');
  assert.ok(!html.includes('rastegardev'), 'popup.html must not reference outdated rastegardev URLs');

  const blankLinks = html.match(/<a\b[^>]*target="_blank"[^>]*>/g) || [];
  assert.ok(blankLinks.length >= 4, 'Expected footer external links');
  for (const tag of blankLinks) {
    assert.ok(
      /rel="[^"]*noopener[^"]*noreferrer[^"]*"/.test(tag),
      `External link missing rel="noopener noreferrer": ${tag}`
    );
  }

  const css = fs.readFileSync(path.join(ROOT, 'popup.css'), 'utf8');
  assert.ok(!/https?:\/\//i.test(css), 'popup.css must not load remote external resources');

  const popupJsSrc = fs.readFileSync(path.join(ROOT, 'popup.js'), 'utf8');
  assert.ok(!/\.style\./.test(popupJsSrc), 'popup.js must not mutate inline styles (strict style-src self CSP)');
});

// 5. Popup HTML / JS i18n parity & DOM reference consistency
test('Popup i18n keys match 100% between fa and en, and all data-i18n keys exist', () => {
  const popupJs = fs.readFileSync(path.join(ROOT, 'popup.js'), 'utf8');
  const popupHtml = fs.readFileSync(path.join(ROOT, 'popup.html'), 'utf8');

  const i18nMatch = popupJs.match(/const I18N = Object\.freeze\((\{[\s\S]*?\n  \})\);/);
  assert.ok(i18nMatch, 'Could not locate I18N dictionary in popup.js');
  const i18n = vm.runInNewContext(`(${i18nMatch[1]})`);

  const faKeys = Object.keys(i18n.fa).sort();
  const enKeys = Object.keys(i18n.en).sort();
  assert.deepEqual(faKeys, enKeys, 'FA and EN i18n key sets must be identical');

  const htmlKeys = [...popupHtml.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(htmlKeys.length > 10, 'Expected data-i18n bindings in popup.html');
  for (const key of htmlKeys) {
    assert.ok(key in i18n.fa, `Missing fa translation for data-i18n="${key}"`);
    assert.ok(key in i18n.en, `Missing en translation for data-i18n="${key}"`);
  }
});

test('README.md has no leftover placeholders or outdated repo URLs', () => {
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  assert.ok(!readme.includes('[your email address]'), 'Placeholder email still in README');
  assert.ok(!readme.includes('[آدرس ایمیل شما]'), 'Persian placeholder email still in README');
  assert.ok(!readme.includes('rastegardev'), 'Outdated rastegardev link still in README');
  assert.ok(readme.includes('inforastegar/css-layout-hack-extension'));
  assert.ok(readme.includes('Rava CRM') && readme.includes('دیزاین سیستم سی‌آرام روا'));
  assert.ok(readme.includes('## English Documentation'));
});

// 6. Behavioral Simulation of background.js
async function testAsync(name, fn) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.message}`);
    failed++;
  }
}

await testAsync('background.js lifecycle: enable, live update, disable, restricted URL, and sender.id guard', async () => {
  const insertedCss = [];
  const removedCss = [];
  const badges = new Map();
  const sessionStore = {};
  const localStore = {};
  let messageListener = null;
  let updatedListener = null;
  let tabActiveInContent = false;

  const tabs = new Map([
    [10, { id: 10, url: 'https://ravacrm.ir/features' }],
    [20, { id: 20, url: 'chrome://extensions' }]
  ]);

  const sandbox = {
    console,
    URL,
    importScripts: (rel) => {
      const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      vm.runInContext(code, ctx);
    },
    chrome: {
      runtime: {
        id: 'ext-valid-id',
        onInstalled: { addListener: () => {} },
        onMessage: { addListener: (fn) => { messageListener = fn; } }
      },
      storage: {
        local: {
          get: async () => ({ ...localStore }),
          set: async (obj) => Object.assign(localStore, obj),
          remove: async (keys) => keys.forEach((k) => delete localStore[k])
        },
        session: {
          get: async () => ({ ...sessionStore }),
          set: async (obj) => Object.assign(sessionStore, obj)
        }
      },
      action: {
        setBadgeText: async ({ tabId, text }) => badges.set(tabId, text),
        setBadgeBackgroundColor: async () => {},
        setBadgeTextColor: async () => {}
      },
      tabs: {
        get: async (id) => {
          const t = tabs.get(id);
          if (!t) throw new Error('Tab not found');
          return t;
        },
        query: async () => [tabs.get(10)],
        sendMessage: async (tabId, msg) => {
          if (msg.type === 'CLH_PING') return tabActiveInContent ? { ok: true } : null;
          if (msg.type === 'CLH_APPLY') {
            tabActiveInContent = true;
            return { ok: true, active: true, stats: { elementCount: 120, zIndexCount: 4, overflowCount: 0 } };
          }
          if (msg.type === 'CLH_GET_STATS') {
            return { ok: true, active: tabActiveInContent, stats: { elementCount: 120, zIndexCount: 4, overflowCount: 0 } };
          }
          if (msg.type === 'CLH_TEARDOWN') {
            tabActiveInContent = false;
            return { ok: true, active: false };
          }
          return null;
        },
        onRemoved: { addListener: () => {} },
        onUpdated: { addListener: (fn) => { updatedListener = fn; } }
      },
      scripting: {
        insertCSS: async ({ css }) => insertedCss.push(css),
        removeCSS: async ({ css }) => removedCss.push(css),
        executeScript: async () => {}
      },
      commands: {
        onCommand: { addListener: () => {} }
      }
    }
  };
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'background.js'), 'utf8'), ctx);

  assert.ok(messageListener, 'onMessage listener must be registered');

  const send = (msg, senderId = 'ext-valid-id') =>
    new Promise((resolve) => {
      const keepAlive = messageListener(msg, { id: senderId }, resolve);
      if (!keepAlive) resolve({ ignored: true });
    });

  // Spoofed sender must be rejected
  const spoof = await send({ type: 'CLH_ENABLE', tabId: 10 }, 'evil-extension-id');
  assert.equal(spoof.ignored, true, 'Untrusted sender.id must be ignored');

  // Restricted tab must be blocked cleanly
  const restricted = await send({ type: 'CLH_ENABLE', tabId: 20 });
  assert.equal(restricted.ok, false);
  assert.equal(restricted.error, 'restricted_url');

  // Enable on valid tab
  const enabled = await send({ type: 'CLH_ENABLE', tabId: 10, settings: { mode: 'depth', outlineWidth: 1, fillOpacity: 10 } });
  assert.equal(enabled.ok, true);
  assert.equal(enabled.active, true);
  assert.equal(badges.get(10), 'ON');
  assert.equal(insertedCss.length, 1);

  // Live update removes old CSS and inserts new CSS
  const updated = await send({ type: 'CLH_UPDATE', tabId: 10, settings: { mode: 'wireframe', outlineWidth: 2, fillOpacity: 0 } });
  assert.equal(updated.ok, true);
  assert.equal(insertedCss.length, 2);
  assert.equal(removedCss.length, 1);
  assert.equal(removedCss[0], insertedCss[0], 'Exact previous CSS must be removed on update');

  // Disable cleanly removes current CSS and clears badge
  const disabled = await send({ type: 'CLH_DISABLE', tabId: 10 });
  assert.equal(disabled.ok, true);
  assert.equal(disabled.active, false);
  assert.equal(badges.get(10), '');
  assert.equal(removedCss.length, 2);
  assert.equal(removedCss[1], insertedCss[1], 'Exact active CSS must be removed on disable');

  // Re-enable then simulate tab reload -> badge & session cleared
  await send({ type: 'CLH_ENABLE', tabId: 10 });
  assert.equal(badges.get(10), 'ON');
  await updatedListener(10, { status: 'loading' });
  assert.equal(badges.get(10), '', 'Reloading a tab must clear active badge');
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) {
  process.exit(1);
}
