/*
 * CSS Layout Hack — High-Performance Isolated Shadow DOM Inspector Engine
 * - Closed Shadow DOM + adoptedStyleSheets (zero host DOM mutation, zero CSS collision, CSP-safe)
 * - Strict Read-Then-Write batching + rAF throttling (zero forced synchronous reflow / layout thrashing)
 * - Hover Box-Model Inspector, Z-Index Badges, and Horizontal Overflow Detector
 * - Zero innerHTML usage (DOM API + textContent only)
 */
(() => {
  'use strict';

  if (globalThis.__CLH_ENGINE__) {
    return;
  }

  const Config = globalThis.__CLH_CONFIG__;
  const ROOT_ID = 'clh-overlay-root';
  const MAX_SCAN_ELEMENTS = 2500;
  const MAX_ZINDEX_BADGES = 80;
  const MAX_OVERFLOW_BOXES = 40;

  const SHADOW_CSS = `
    :host {
      all: initial;
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      pointer-events: none;
      z-index: 2147483647;
      contain: layout style;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    .layer {
      position: fixed;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
    }
    .z-badge {
      position: fixed;
      top: 0;
      left: 0;
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 1px 5px;
      border-radius: 5px;
      background: rgba(15, 23, 42, 0.88);
      color: #fdba74;
      border: 1px solid rgba(249, 115, 22, 0.65);
      font-size: 10px;
      font-weight: 700;
      line-height: 1.35;
      letter-spacing: 0.01em;
      white-space: nowrap;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.3);
      will-change: transform;
    }
    .z-badge-high {
      background: rgba(154, 52, 18, 0.94);
      color: #fff7ed;
      border-color: #fb923c;
    }
    .overflow-box {
      position: fixed;
      top: 0;
      left: 0;
      box-sizing: border-box;
      border: 2px dashed #e11d48;
      background: rgba(225, 29, 72, 0.14);
      border-radius: 3px;
      will-change: transform;
    }
    .overflow-tag {
      position: absolute;
      top: 2px;
      right: 2px;
      padding: 1px 5px;
      border-radius: 4px;
      background: #e11d48;
      color: #ffffff;
      font-size: 10px;
      font-weight: 700;
      line-height: 1.3;
      white-space: nowrap;
    }
    .hover-margin {
      position: fixed;
      top: 0;
      left: 0;
      box-sizing: border-box;
      background: rgba(251, 146, 60, 0.18);
      border: 1px dashed rgba(234, 88, 12, 0.75);
      display: none;
      will-change: transform;
    }
    .hover-box {
      position: fixed;
      top: 0;
      left: 0;
      box-sizing: border-box;
      border: 2px solid #ea580c;
      background: rgba(249, 115, 22, 0.10);
      box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.65);
      display: none;
      will-change: transform;
    }
    .tooltip {
      position: fixed;
      top: 0;
      left: 0;
      max-width: 310px;
      padding: 8px 10px;
      border-radius: 10px;
      background: rgba(15, 23, 42, 0.95);
      color: #f8fafc;
      border: 1px solid rgba(249, 115, 22, 0.45);
      box-shadow: 0 10px 28px -8px rgba(15, 23, 42, 0.55);
      font-size: 11px;
      line-height: 1.45;
      direction: ltr;
      text-align: left;
      display: none;
      will-change: transform;
    }
    .tt-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 5px;
      padding-bottom: 4px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.22);
    }
    .tt-sel {
      font-weight: 700;
      color: #fb923c;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      max-width: 195px;
    }
    .tt-dim {
      font-weight: 700;
      color: #38bdf8;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .tt-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-bottom: 4px;
    }
    .tt-chip {
      display: inline-block;
      padding: 1px 5px;
      border-radius: 4px;
      background: rgba(30, 41, 59, 0.95);
      border: 1px solid rgba(148, 163, 184, 0.24);
      color: #e2e8f0;
      font-size: 10px;
      font-weight: 600;
    }
    .tt-chip-accent {
      background: rgba(234, 88, 12, 0.22);
      border-color: rgba(251, 146, 60, 0.5);
      color: #fed7aa;
    }
    .tt-meta {
      color: #94a3b8;
      font-size: 10px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  `;

  const state = {
    active: false,
    settings: Config ? Config.normalizeSettings({}) : {
      mode: 'depth',
      outlineWidth: 1,
      fillOpacity: 10,
      hoverInspector: true,
      showZIndex: true,
      detectOverflow: false
    },
    host: null,
    shadow: null,
    zLayer: null,
    overflowLayer: null,
    hoverMarginEl: null,
    hoverBoxEl: null,
    tooltipEl: null,
    ttSelEl: null,
    ttDimEl: null,
    ttChipsEl: null,
    ttMetaEl: null,
    rafRefreshId: 0,
    rafHoverId: 0,
    lastPointerX: -1,
    lastPointerY: -1,
    lastHoveredEl: null,
    listenersBound: false,
    stats: {
      elementCount: 0,
      zIndexCount: 0,
      overflowCount: 0
    }
  };

  function ensureOverlayHost() {
    if (state.host && state.host.isConnected && state.shadow) {
      return;
    }

    const existing = document.getElementById(ROOT_ID);
    if (existing) {
      existing.remove();
    }

    const host = document.createElement('div');
    host.id = ROOT_ID;
    host.setAttribute('aria-hidden', 'true');

    const shadow = host.attachShadow({ mode: 'closed' });

    // CSP-safe adoptedStyleSheets with safe fallback
    let adopted = false;
    try {
      if (typeof CSSStyleSheet === 'function' && 'adoptedStyleSheets' in shadow) {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(SHADOW_CSS);
        shadow.adoptedStyleSheets = [sheet];
        adopted = true;
      }
    } catch {
      adopted = false;
    }

    if (!adopted) {
      const styleEl = document.createElement('style');
      styleEl.textContent = SHADOW_CSS;
      shadow.appendChild(styleEl);
    }

    const overflowLayer = document.createElement('div');
    overflowLayer.className = 'layer';

    const zLayer = document.createElement('div');
    zLayer.className = 'layer';

    const hoverMarginEl = document.createElement('div');
    hoverMarginEl.className = 'hover-margin';

    const hoverBoxEl = document.createElement('div');
    hoverBoxEl.className = 'hover-box';

    const tooltipEl = document.createElement('div');
    tooltipEl.className = 'tooltip';

    const ttHead = document.createElement('div');
    ttHead.className = 'tt-head';

    const ttSelEl = document.createElement('span');
    ttSelEl.className = 'tt-sel';

    const ttDimEl = document.createElement('span');
    ttDimEl.className = 'tt-dim';

    ttHead.appendChild(ttSelEl);
    ttHead.appendChild(ttDimEl);

    const ttChipsEl = document.createElement('div');
    ttChipsEl.className = 'tt-chips';

    const ttMetaEl = document.createElement('div');
    ttMetaEl.className = 'tt-meta';

    tooltipEl.appendChild(ttHead);
    tooltipEl.appendChild(ttChipsEl);
    tooltipEl.appendChild(ttMetaEl);

    shadow.appendChild(overflowLayer);
    shadow.appendChild(zLayer);
    shadow.appendChild(hoverMarginEl);
    shadow.appendChild(hoverBoxEl);
    shadow.appendChild(tooltipEl);

    (document.documentElement || document.body).appendChild(host);

    state.host = host;
    state.shadow = shadow;
    state.overflowLayer = overflowLayer;
    state.zLayer = zLayer;
    state.hoverMarginEl = hoverMarginEl;
    state.hoverBoxEl = hoverBoxEl;
    state.tooltipEl = tooltipEl;
    state.ttSelEl = ttSelEl;
    state.ttDimEl = ttDimEl;
    state.ttChipsEl = ttChipsEl;
    state.ttMetaEl = ttMetaEl;
  }

  function clearChildren(node) {
    if (!node) return;
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function hideHoverOverlay() {
    if (state.hoverMarginEl) state.hoverMarginEl.style.display = 'none';
    if (state.hoverBoxEl) state.hoverBoxEl.style.display = 'none';
    if (state.tooltipEl) state.tooltipEl.style.display = 'none';
    state.lastHoveredEl = null;
  }

  function formatSelector(el) {
    const tag = el.tagName ? el.tagName.toLowerCase() : 'node';
    let out = tag;
    if (el.id && typeof el.id === 'string') {
      out += `#${el.id.slice(0, 28)}`;
    }
    if (el.classList && el.classList.length > 0) {
      const classes = Array.from(el.classList)
        .filter((c) => c && c.length <= 32)
        .slice(0, 2);
      if (classes.length > 0) {
        out += `.${classes.join('.')}`;
      }
    }
    return out;
  }

  function compactBoxSides(top, right, bottom, left) {
    const t = Math.round(parseFloat(top) || 0);
    const r = Math.round(parseFloat(right) || 0);
    const b = Math.round(parseFloat(bottom) || 0);
    const l = Math.round(parseFloat(left) || 0);
    if (t === 0 && r === 0 && b === 0 && l === 0) return '0';
    if (t === r && r === b && b === l) return `${t}px`;
    if (t === b && r === l) return `${t}px ${r}px`;
    return `${t} ${r} ${b} ${l}px`;
  }

  function renderHoverForPoint(x, y) {
    if (!state.active || !state.settings.hoverInspector) {
      hideHoverOverlay();
      return;
    }

    const target = document.elementFromPoint(x, y);
    if (
      !target ||
      target === state.host ||
      target === document.documentElement ||
      target === document.body
    ) {
      hideHoverOverlay();
      return;
    }

    // READ PHASE (single batch)
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      hideHoverOverlay();
      return;
    }

    const cs = getComputedStyle(target);
    const mt = parseFloat(cs.marginTop) || 0;
    const mr = parseFloat(cs.marginRight) || 0;
    const mb = parseFloat(cs.marginBottom) || 0;
    const ml = parseFloat(cs.marginLeft) || 0;
    const display = cs.display;
    const position = cs.position;
    const zIndex = cs.zIndex;
    const fontSize = cs.fontSize;
    const padSummary = compactBoxSides(cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft);
    const marSummary = compactBoxSides(cs.marginTop, cs.marginRight, cs.marginBottom, cs.marginLeft);
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // WRITE PHASE (isolated Shadow DOM only, GPU-composited transforms)
    const hasMargin = mt > 0 || mr > 0 || mb > 0 || ml > 0;
    if (hasMargin) {
      state.hoverMarginEl.style.display = 'block';
      state.hoverMarginEl.style.transform = `translate3d(${Math.round(rect.left - ml)}px, ${Math.round(rect.top - mt)}px, 0)`;
      state.hoverMarginEl.style.width = `${Math.max(0, Math.round(rect.width + ml + mr))}px`;
      state.hoverMarginEl.style.height = `${Math.max(0, Math.round(rect.height + mt + mb))}px`;
    } else {
      state.hoverMarginEl.style.display = 'none';
    }

    state.hoverBoxEl.style.display = 'block';
    state.hoverBoxEl.style.transform = `translate3d(${Math.round(rect.left)}px, ${Math.round(rect.top)}px, 0)`;
    state.hoverBoxEl.style.width = `${Math.round(rect.width)}px`;
    state.hoverBoxEl.style.height = `${Math.round(rect.height)}px`;

    if (state.lastHoveredEl !== target) {
      state.lastHoveredEl = target;
      state.ttSelEl.textContent = formatSelector(target);
      state.ttDimEl.textContent = `${Math.round(rect.width)} × ${Math.round(rect.height)} px`;

      clearChildren(state.ttChipsEl);
      const chips = [
        { text: display, accent: display.includes('flex') || display.includes('grid') },
        { text: position, accent: position === 'fixed' || position === 'sticky' }
      ];
      if (zIndex && zIndex !== 'auto') {
        chips.push({ text: `z:${zIndex}`, accent: true });
      }
      if (fontSize) {
        chips.push({ text: fontSize, accent: false });
      }

      const frag = document.createDocumentFragment();
      for (const chip of chips) {
        const span = document.createElement('span');
        span.className = chip.accent ? 'tt-chip tt-chip-accent' : 'tt-chip';
        span.textContent = chip.text;
        frag.appendChild(span);
      }
      state.ttChipsEl.appendChild(frag);
      state.ttMetaEl.textContent = `pad: ${padSummary}  ·  mar: ${marSummary}`;
    }

    state.tooltipEl.style.display = 'block';
    const ttWidth = 260;
    const ttHeight = 76;
    const pad = 12;
    let tx = x + 14;
    let ty = y + 16;
    if (tx + ttWidth > vw - pad) {
      tx = Math.max(pad, x - ttWidth - 14);
    }
    if (ty + ttHeight > vh - pad) {
      ty = Math.max(pad, y - ttHeight - 14);
    }
    state.tooltipEl.style.transform = `translate3d(${Math.round(tx)}px, ${Math.round(ty)}px, 0)`;
  }

  function hasClippingAncestor(el, cache) {
    let cur = el.parentElement;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (cache.has(cur)) {
        if (cache.get(cur)) return true;
      } else {
        const ox = getComputedStyle(cur).overflowX;
        const clips = ox === 'hidden' || ox === 'clip' || ox === 'auto' || ox === 'scroll';
        cache.set(cur, clips);
        if (clips) return true;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  /**
   * Strict Read-Then-Write overlay refresh for Z-Index badges & Horizontal Overflow detection.
   */
  function refreshStaticOverlays() {
    if (!state.active || !state.shadow) return;

    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = window.innerHeight;
    const body = document.body;

    if (!body) {
      state.stats = { elementCount: 0, zIndexCount: 0, overflowCount: 0 };
      return;
    }

    const allNodes = body.getElementsByTagName('*');
    const totalElements = allNodes.length;
    const scanLimit = Math.min(totalElements, MAX_SCAN_ELEMENTS);

    const zCandidates = [];
    const overflowCandidates = [];
    const clipCache = new WeakMap();
    const wantZ = state.settings.showZIndex;
    const wantOverflow = state.settings.detectOverflow;

    // PHASE 1: READ ONLY (no DOM mutations in this loop -> zero forced reflows!)
    if (wantZ || wantOverflow) {
      for (let i = 0; i < scanLimit; i++) {
        const el = allNodes[i];
        if (!el || el.id === ROOT_ID) continue;

        const tag = el.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'META' || tag === 'NOSCRIPT') {
          continue;
        }

        const rect = el.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2) continue;

        const inViewport = rect.bottom > 0 && rect.top < vh && rect.right > 0 && rect.left < vw;

        if (wantOverflow && overflowCandidates.length < MAX_OVERFLOW_BOXES) {
          const overRight = rect.right - vw;
          const overLeft = -rect.left;
          if ((overRight > 1.5 || overLeft > 1.5) && rect.bottom > 0 && rect.top < vh) {
            if (!hasClippingAncestor(el, clipCache)) {
              const amount = Math.round(Math.max(overRight, overLeft));
              overflowCandidates.push({
                left: Math.max(0, Math.round(rect.left)),
                top: Math.max(0, Math.round(rect.top)),
                width: Math.min(vw, Math.round(rect.width)),
                height: Math.min(vh, Math.round(rect.height)),
                amount
              });
            }
          }
        }

        if (wantZ && inViewport && rect.width >= 16 && rect.height >= 12) {
          const cs = getComputedStyle(el);
          if (
            cs.zIndex !== 'auto' &&
            cs.visibility !== 'hidden' &&
            cs.opacity !== '0'
          ) {
            const zNum = Number(cs.zIndex);
            zCandidates.push({
              zLabel: cs.zIndex,
              zNum: Number.isFinite(zNum) ? zNum : 0,
              left: Math.round(Math.max(4, Math.min(vw - 68, rect.left + 3))),
              top: Math.round(Math.max(4, Math.min(vh - 22, rect.top + 3)))
            });
          }
        }
      }
    }

    // Prioritize higher stacking layers when a page has many positioned elements
    if (zCandidates.length > MAX_ZINDEX_BADGES) {
      zCandidates.sort((a, b) => b.zNum - a.zNum);
      zCandidates.length = MAX_ZINDEX_BADGES;
    }

    // PHASE 2: WRITE ONLY (single DocumentFragment swap per isolated Shadow DOM layer)
    clearChildren(state.zLayer);
    if (wantZ && zCandidates.length > 0) {
      const zFrag = document.createDocumentFragment();
      for (const item of zCandidates) {
        const badge = document.createElement('span');
        badge.className = item.zNum >= 100 ? 'z-badge z-badge-high' : 'z-badge';
        badge.textContent = `z:${item.zLabel}`;
        badge.style.transform = `translate3d(${item.left}px, ${item.top}px, 0)`;
        zFrag.appendChild(badge);
      }
      state.zLayer.appendChild(zFrag);
    }

    clearChildren(state.overflowLayer);
    if (wantOverflow && overflowCandidates.length > 0) {
      const oFrag = document.createDocumentFragment();
      for (const box of overflowCandidates) {
        const div = document.createElement('div');
        div.className = 'overflow-box';
        div.style.transform = `translate3d(${box.left}px, ${box.top}px, 0)`;
        div.style.width = `${box.width}px`;
        div.style.height = `${box.height}px`;

        const tag = document.createElement('span');
        tag.className = 'overflow-tag';
        tag.textContent = `Overflow +${box.amount}px`;
        div.appendChild(tag);
        oFrag.appendChild(div);
      }
      state.overflowLayer.appendChild(oFrag);
    }

    state.stats = {
      elementCount: totalElements,
      zIndexCount: zCandidates.length,
      overflowCount: overflowCandidates.length
    };
  }

  function scheduleRefresh() {
    if (!state.active || state.rafRefreshId) return;
    state.rafRefreshId = requestAnimationFrame(() => {
      state.rafRefreshId = 0;
      refreshStaticOverlays();
    });
  }

  function onPointerMove(event) {
    if (!state.active || !state.settings.hoverInspector) return;
    state.lastPointerX = event.clientX;
    state.lastPointerY = event.clientY;
    if (state.rafHoverId) return;
    state.rafHoverId = requestAnimationFrame(() => {
      state.rafHoverId = 0;
      renderHoverForPoint(state.lastPointerX, state.lastPointerY);
    });
  }

  function onPointerLeave() {
    hideHoverOverlay();
  }

  function bindListeners() {
    if (state.listenersBound) return;
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', scheduleRefresh, { passive: true, capture: true });
    window.addEventListener('resize', scheduleRefresh, { passive: true });
    document.documentElement.addEventListener('mouseleave', onPointerLeave, { passive: true });
    state.listenersBound = true;
  }

  function unbindListeners() {
    if (!state.listenersBound) return;
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('scroll', scheduleRefresh, { capture: true });
    window.removeEventListener('resize', scheduleRefresh);
    document.documentElement.removeEventListener('mouseleave', onPointerLeave);
    state.listenersBound = false;
  }

  function applySettings(rawSettings) {
    state.settings = Config ? Config.normalizeSettings(rawSettings) : { ...state.settings, ...rawSettings };
    state.active = true;
    ensureOverlayHost();
    bindListeners();
    if (!state.settings.hoverInspector) {
      hideHoverOverlay();
    }
    refreshStaticOverlays();
    return { ...state.stats };
  }

  function teardown() {
    state.active = false;
    if (state.rafRefreshId) {
      cancelAnimationFrame(state.rafRefreshId);
      state.rafRefreshId = 0;
    }
    if (state.rafHoverId) {
      cancelAnimationFrame(state.rafHoverId);
      state.rafHoverId = 0;
    }
    unbindListeners();
    if (state.host && state.host.parentNode) {
      state.host.parentNode.removeChild(state.host);
    }
    state.host = null;
    state.shadow = null;
    state.zLayer = null;
    state.overflowLayer = null;
    state.hoverMarginEl = null;
    state.hoverBoxEl = null;
    state.tooltipEl = null;
    state.lastHoveredEl = null;
    state.stats = { elementCount: 0, zIndexCount: 0, overflowCount: 0 };
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!sender || sender.id !== chrome.runtime.id) return false;
    if (!message || typeof message.type !== 'string') return false;

    switch (message.type) {
      case 'CLH_PING':
        sendResponse({ ok: true, active: state.active });
        return false;
      case 'CLH_APPLY': {
        const stats = applySettings(message.settings);
        sendResponse({ ok: true, active: true, stats });
        return false;
      }
      case 'CLH_GET_STATS':
        if (state.active) {
          refreshStaticOverlays();
        }
        sendResponse({ ok: true, active: state.active, stats: { ...state.stats } });
        return false;
      case 'CLH_TEARDOWN':
        teardown();
        sendResponse({ ok: true, active: false });
        return false;
      default:
        return false;
    }
  });

  globalThis.__CLH_ENGINE__ = Object.freeze({
    applySettings,
    teardown,
    getState: () => ({ active: state.active, stats: { ...state.stats } })
  });
})();
