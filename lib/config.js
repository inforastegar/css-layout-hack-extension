/*
 * CSS Layout Hack — Shared Configuration, Sanitization & High-Performance CSS Builder
 * Zero external dependencies; usable in MV3 Service Worker, Popup, Content Script, and Node tests.
 */
(function initConfig(root) {
  'use strict';

  const VALID_MODES = Object.freeze(['depth', 'semantic', 'wireframe']);
  const VALID_THEMES = Object.freeze(['light', 'dark', 'system']);
  const VALID_LANGS = Object.freeze(['fa', 'en']);

  const DEFAULTS = Object.freeze({
    mode: 'depth',
    outlineWidth: 1,
    fillOpacity: 10,
    hoverInspector: true,
    showZIndex: true,
    detectOverflow: false,
    uiTheme: 'system',
    uiLang: 'fa'
  });

  // High-contrast, colorblind-conscious palette anchored by Rava Orange (#ea580c)
  const DEPTH_PALETTE = Object.freeze([
    { key: 'L1', hex: '#ea580c', rgb: '234, 88, 12',  labelFa: 'لایه ۱', labelEn: 'Depth 1' },
    { key: 'L2', hex: '#2563eb', rgb: '37, 99, 235',  labelFa: 'لایه ۲', labelEn: 'Depth 2' },
    { key: 'L3', hex: '#059669', rgb: '5, 150, 105',  labelFa: 'لایه ۳', labelEn: 'Depth 3' },
    { key: 'L4', hex: '#7c3aed', rgb: '124, 58, 237', labelFa: 'لایه ۴', labelEn: 'Depth 4' },
    { key: 'L5', hex: '#e11d48', rgb: '225, 29, 72',  labelFa: 'لایه ۵', labelEn: 'Depth 5' },
    { key: 'L6', hex: '#0891b2', rgb: '8, 145, 178',  labelFa: 'لایه ۶+', labelEn: 'Depth 6+' }
  ]);

  const SEMANTIC_PALETTE = Object.freeze([
    {
      key: 'landmark',
      hex: '#ea580c',
      rgb: '234, 88, 12',
      labelFa: 'ساختار اصلی',
      labelEn: 'Landmarks',
      selector: 'header, nav, main, section, article, aside, footer'
    },
    {
      key: 'container',
      hex: '#2563eb',
      rgb: '37, 99, 235',
      labelFa: 'کانتینرها',
      labelEn: 'Containers',
      selector: 'div, ul, ol, li, dl, table, form, fieldset, dialog'
    },
    {
      key: 'interactive',
      hex: '#059669',
      rgb: '5, 150, 105',
      labelFa: 'تعاملی',
      labelEn: 'Interactive',
      selector: 'a, button, input, select, textarea, label, summary'
    },
    {
      key: 'media',
      hex: '#7c3aed',
      rgb: '124, 58, 237',
      labelFa: 'رسانه',
      labelEn: 'Media',
      selector: 'img, picture, svg, video, audio, canvas, iframe, figure'
    },
    {
      key: 'text',
      hex: '#e11d48',
      rgb: '225, 29, 72',
      labelFa: 'متن و تیتر',
      labelEn: 'Typography',
      selector: 'h1, h2, h3, h4, h5, h6, p, blockquote, pre, code'
    }
  ]);

  const RESTRICTED_PROTOCOLS = Object.freeze([
    'chrome:',
    'chrome-extension:',
    'edge:',
    'brave:',
    'opera:',
    'vivaldi:',
    'arc:',
    'about:',
    'view-source:',
    'devtools:',
    'data:',
    'javascript:',
    'blob:'
  ]);

  const RESTRICTED_HOSTS = Object.freeze([
    'chromewebstore.google.com',
    'chrome.google.com',
    'microsoftedge.microsoft.com',
    'addons.mozilla.org'
  ]);

  function normalizeMode(value) {
    return VALID_MODES.includes(value) ? value : DEFAULTS.mode;
  }

  function normalizeOutlineWidth(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return DEFAULTS.outlineWidth;
    const clamped = Math.min(3, Math.max(1, num));
    return Math.round(clamped * 2) / 2;
  }

  function normalizeFillOpacity(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return DEFAULTS.fillOpacity;
    const clamped = Math.min(25, Math.max(0, num));
    return Math.round(clamped / 5) * 5;
  }

  function normalizeBool(value, fallback) {
    return typeof value === 'boolean' ? value : fallback;
  }

  function normalizeTheme(value) {
    return VALID_THEMES.includes(value) ? value : DEFAULTS.uiTheme;
  }

  function normalizeLang(value) {
    return VALID_LANGS.includes(value) ? value : DEFAULTS.uiLang;
  }

  function normalizeSettings(raw) {
    const input = raw && typeof raw === 'object' ? raw : {};
    return {
      mode: normalizeMode(input.mode),
      outlineWidth: normalizeOutlineWidth(input.outlineWidth),
      fillOpacity: normalizeFillOpacity(input.fillOpacity),
      hoverInspector: normalizeBool(input.hoverInspector, DEFAULTS.hoverInspector),
      showZIndex: normalizeBool(input.showZIndex, DEFAULTS.showZIndex),
      detectOverflow: normalizeBool(input.detectOverflow, DEFAULTS.detectOverflow),
      uiTheme: normalizeTheme(input.uiTheme),
      uiLang: normalizeLang(input.uiLang)
    };
  }

  /**
   * Returns { ok: boolean, reason: 'ok' | 'empty' | 'protocol' | 'store' | 'invalid' }
   */
  function inspectUrlStatus(rawUrl) {
    if (typeof rawUrl !== 'string' || rawUrl.trim() === '') {
      return { ok: false, reason: 'empty' };
    }
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return { ok: false, reason: 'invalid' };
    }

    const protocol = parsed.protocol.toLowerCase();
    if (RESTRICTED_PROTOCOLS.includes(protocol)) {
      return { ok: false, reason: 'protocol' };
    }
    if (protocol !== 'http:' && protocol !== 'https:' && protocol !== 'file:') {
      return { ok: false, reason: 'protocol' };
    }

    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    if (
      host === 'chromewebstore.google.com' ||
      (host === 'chrome.google.com' && path.startsWith('/webstore')) ||
      (host === 'microsoftedge.microsoft.com' && path.startsWith('/addons')) ||
      host === 'addons.mozilla.org'
    ) {
      return { ok: false, reason: 'store' };
    }

    return { ok: true, reason: 'ok', host: host || 'local-file' };
  }

  function isInspectableUrl(rawUrl) {
    return inspectUrlStatus(rawUrl).ok;
  }

  /**
   * Generates a CSP-safe, high-performance CSS stylesheet strictly from normalized settings.
   * Uses O(1) direct-child combinators (body > *) instead of exponential (* * * * * *) selectors.
   * Never mutates text colors so page content stays readable.
   */
  function buildLayoutCss(rawSettings) {
    const s = normalizeSettings(rawSettings);
    const width = `${s.outlineWidth}px`;
    const offset = `-${s.outlineWidth}px`;
    const alpha = s.mode === 'wireframe' ? 0 : Number((s.fillOpacity / 100).toFixed(2));
    const hasBg = alpha > 0;

    const rules = [];

    if (s.mode === 'depth') {
      const deep = DEPTH_PALETTE[5];
      rules.push(
        `body * { outline: ${width} solid rgba(${deep.rgb}, 0.72) !important; outline-offset: ${offset} !important;${
          hasBg ? ` background-color: rgba(${deep.rgb}, ${alpha}) !important;` : ''
        } }`
      );

      // Direct child combinators avoid ancestor backtracking completely
      const childSelectors = [
        'body > *',
        'body > * > *',
        'body > * > * > *',
        'body > * > * > * > *',
        'body > * > * > * > * > *'
      ];

      for (let i = 0; i < childSelectors.length; i++) {
        const swatch = DEPTH_PALETTE[i];
        rules.push(
          `${childSelectors[i]} { outline-color: rgba(${swatch.rgb}, 0.88) !important;${
            hasBg ? ` background-color: rgba(${swatch.rgb}, ${alpha}) !important;` : ''
          } }`
        );
      }
    } else if (s.mode === 'semantic') {
      rules.push(
        `body * { outline: ${width} solid rgba(100, 116, 139, 0.45) !important; outline-offset: ${offset} !important; }`
      );
      for (const item of SEMANTIC_PALETTE) {
        rules.push(
          `${item.selector} { outline: ${width} solid rgba(${item.rgb}, 0.88) !important; outline-offset: ${offset} !important;${
            hasBg ? ` background-color: rgba(${item.rgb}, ${alpha}) !important;` : ''
          } }`
        );
      }
    } else {
      // Wireframe: crisp outlines only, zero background tint
      rules.push(
        `body * { outline: ${width} solid rgba(59, 130, 246, 0.58) !important; outline-offset: ${offset} !important; }`
      );
      rules.push(
        `header, nav, main, section, article, aside, footer { outline: ${width} solid rgba(234, 88, 12, 0.9) !important; outline-offset: ${offset} !important; }`
      );
      rules.push(
        `a, button, input, select, textarea { outline: ${width} solid rgba(5, 150, 105, 0.85) !important; outline-offset: ${offset} !important; }`
      );
      rules.push(
        `img, picture, svg, video, canvas, iframe { outline: ${width} solid rgba(124, 58, 237, 0.82) !important; outline-offset: ${offset} !important; }`
      );
    }

    // Never outline our own Shadow DOM overlay host (ID specificity wins cleanly in O(1))
    rules.push(
      '#clh-overlay-root { outline: none !important; background-color: transparent !important; }'
    );

    return rules.join('\n');
  }

  function getLegendForMode(mode) {
    const safeMode = normalizeMode(mode);
    if (safeMode === 'semantic') {
      return SEMANTIC_PALETTE.map((item) => ({
        key: item.key,
        hex: item.hex,
        labelFa: item.labelFa,
        labelEn: item.labelEn
      }));
    }
    if (safeMode === 'wireframe') {
      return [
        { key: 'landmark', hex: '#ea580c', labelFa: 'ساختار اصلی', labelEn: 'Landmarks' },
        { key: 'element', hex: '#3b82f6', labelFa: 'عناصر عمومی', labelEn: 'Elements' },
        { key: 'interactive', hex: '#059669', labelFa: 'تعاملی', labelEn: 'Interactive' },
        { key: 'media', hex: '#7c3aed', labelFa: 'رسانه', labelEn: 'Media' }
      ];
    }
    return DEPTH_PALETTE.map((item) => ({
      key: item.key,
      hex: item.hex,
      labelFa: item.labelFa,
      labelEn: item.labelEn
    }));
  }

  const api = Object.freeze({
    DEFAULTS,
    VALID_MODES,
    VALID_THEMES,
    VALID_LANGS,
    DEPTH_PALETTE,
    SEMANTIC_PALETTE,
    RESTRICTED_HOSTS,
    normalizeMode,
    normalizeOutlineWidth,
    normalizeFillOpacity,
    normalizeBool,
    normalizeTheme,
    normalizeLang,
    normalizeSettings,
    inspectUrlStatus,
    isInspectableUrl,
    buildLayoutCss,
    getLegendForMode
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.__CLH_CONFIG__ = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : self);
