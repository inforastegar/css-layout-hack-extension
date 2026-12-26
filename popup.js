/*
 * CSS Layout Hack — Popup Controller
 * - Rava CRM design system + FA/EN i18n + Light/Dark theme sync
 * - Per-tab real DOM state sync via background service worker
 * - Zero innerHTML usage, strict settings validation, full keyboard accessibility
 */
(() => {
  'use strict';

  const Config = globalThis.__CLH_CONFIG__;

  const I18N = Object.freeze({
    fa: {
      subtitle: 'بازرس بصری لایه‌ها و چیدمان CSS',
      statusChecking: 'در حال بررسی تب فعال…',
      statusReady: 'آماده در {host}',
      statusActive: 'فعال در {host}',
      statusRestricted: 'صفحه محافظت‌شده',
      toggleTitle: 'نمایش لایه‌های چیدمان',
      toggleDesc: 'خطوط تفکیک لایه‌ها، بازرسی شناور، نمایش z-index و تشخیص سرریز افقی در این تب',
      statusOn: 'فعال',
      statusOff: 'غیرفعال',
      settingsTitle: 'تنظیمات نمایش و بازرسی',
      resetAll: 'بازنشانی',
      modeLabel: 'حالت رنگ‌بندی لایه‌ها',
      modeDepth: 'عمق لایه‌ها',
      modeSemantic: 'معنایی',
      modeWireframe: 'خطوط تنها',
      modeChipDepth: 'عمق درخت DOM',
      modeChipSemantic: 'نقش تگ‌های HTML',
      modeChipWireframe: 'بدون رنگ پس‌زمینه',
      outlineLabel: 'ضخامت خطوط',
      opacityLabel: 'شفافیت پس‌زمینه',
      toolsLabel: 'ابزارهای کمکی توسعه‌دهنده',
      toolHoverTitle: 'بازرس شناور عناصر (Hover)',
      toolHoverDesc: 'نمایش ابعاد، تگ، کلاس، حاشیه و display روی هر عنصر',
      toolZTitle: 'نشانگرهای Z-Index',
      toolZDesc: 'نمایش لایه‌بندی عمقی بدون تغییر در DOM صفحه',
      toolOverflowTitle: 'تشخیص سرریز افقی (Overflow)',
      toolOverflowDesc: 'برجسته‌سازی عناصری که باعث اسکرول افقی ناخواسته می‌شوند',
      linkAbout: 'درباره',
      linkPrivacy: 'حریم خصوصی',
      linkSource: 'کد منبع',
      linkIssues: 'گزارش خطا',
      alertRestrictedProtocol: 'مرورگر اجازه‌ی اجرای ابزارهای CSS را در صفحات داخلی (مانند chrome:// و تب جدید) نمی‌دهد. یک وب‌سایت باز کنید و دوباره امتحان کنید.',
      alertRestrictedStore: 'به‌دلیل محدودیت امنیتی مرورگر، امکان بررسی لایه‌ها در صفحه فروشگاه افزونه‌ها وجود ندارد.',
      alertInjectionFailed: 'امکان تزریق لایه بازرسی در این صفحه وجود نداشت. تب را یک‌بار بازخوانی (Reload) کنید و دوباره تلاش کنید.',
      alertResetDone: 'تنظیمات نمایش به حالت پیش‌فرض بازگردانده شد.',
      statsElements: '{count} عنصر',
      statsZIndex: '{count} لایه z-index',
      statsOverflow: '{count} سرریز افقی',
      langSwitchTitle: 'Switch to English',
      themeSwitchTitle: 'تغییر پوسته روشن/تاریک'
    },
    en: {
      subtitle: 'Visual CSS Layer & Layout Inspector',
      statusChecking: 'Inspecting active tab…',
      statusReady: 'Ready on {host}',
      statusActive: 'Active on {host}',
      statusRestricted: 'Protected page',
      toggleTitle: 'CSS Layout Overlay',
      toggleDesc: 'Color-coded layers, live hover box model, z-index badges, and horizontal overflow check',
      statusOn: 'Active',
      statusOff: 'Off',
      settingsTitle: 'Display & Inspector Settings',
      resetAll: 'Reset',
      modeLabel: 'Layer Visualization Mode',
      modeDepth: 'Depth Layers',
      modeSemantic: 'Semantic',
      modeWireframe: 'Wireframe',
      modeChipDepth: 'DOM Nesting Depth',
      modeChipSemantic: 'HTML Tag Roles',
      modeChipWireframe: 'Outlines Only',
      outlineLabel: 'Outline Width',
      opacityLabel: 'Fill Opacity',
      toolsLabel: 'Developer Inspector Tools',
      toolHoverTitle: 'Live Hover Inspector',
      toolHoverDesc: 'Shows dimensions, selector, spacing & layout on hover',
      toolZTitle: 'Z-Index Badges',
      toolZDesc: 'Non-invasive stacking badges in isolated Shadow DOM',
      toolOverflowTitle: 'Horizontal Overflow Detector',
      toolOverflowDesc: 'Highlights elements extending past viewport width',
      linkAbout: 'About',
      linkPrivacy: 'Privacy',
      linkSource: 'Source',
      linkIssues: 'Issues',
      alertRestrictedProtocol: 'Chrome blocks extensions on internal pages (chrome://, New Tab, Extensions). Open any webpage to inspect its layout.',
      alertRestrictedStore: 'Browser security policies prevent inspecting extension store pages.',
      alertInjectionFailed: 'Could not attach inspector to this page. Reload the tab and try again.',
      alertResetDone: 'Display settings restored to defaults.',
      statsElements: '{count} nodes',
      statsZIndex: '{count} z-layers',
      statsOverflow: '{count} overflows',
      langSwitchTitle: 'تغییر به فارسی',
      themeSwitchTitle: 'Toggle light / dark theme'
    }
  });

  const ui = {
    versionBadge: document.getElementById('version-badge'),
    langToggle: document.getElementById('lang-toggle'),
    themeToggle: document.getElementById('theme-toggle'),
    statusPill: document.getElementById('status-pill'),
    statusText: document.getElementById('status-text'),
    liveCounter: document.getElementById('live-counter'),
    alertBox: document.getElementById('alert-box'),
    masterToggle: document.getElementById('master-toggle'),
    toggleBadge: document.getElementById('toggle-badge'),
    resetAll: document.getElementById('reset-all'),
    modeSegmented: document.getElementById('mode-segmented'),
    modeChip: document.getElementById('mode-chip'),
    legendStrip: document.getElementById('legend-strip'),
    outlineWidth: document.getElementById('outline-width'),
    outlineWidthValue: document.getElementById('outline-width-value'),
    fillOpacity: document.getElementById('fill-opacity'),
    fillOpacityValue: document.getElementById('fill-opacity-value'),
    opacityGroup: document.getElementById('opacity-group'),
    optHover: document.getElementById('opt-hover'),
    optZIndex: document.getElementById('opt-zindex'),
    optOverflow: document.getElementById('opt-overflow')
  };

  let currentSettings = Config.normalizeSettings({});
  let currentTabId = null;
  let currentHost = '';
  let isInspectable = false;
  let isActive = false;
  let restrictedReason = '';
  let currentStats = null;
  let alertTimer = 0;

  function t(key, vars) {
    const dict = I18N[currentSettings.uiLang] || I18N.fa;
    let text = dict[key] || I18N.fa[key] || key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        text = text.replace(`{${k}}`, String(v));
      }
    }
    return text;
  }

  function resolveTheme(themePref) {
    if (themePref === 'dark') return 'dark';
    if (themePref === 'light') return 'light';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function applyTheme(themePref) {
    const resolved = resolveTheme(themePref);
    document.documentElement.classList.toggle('dark', resolved === 'dark');
  }

  function showAlert(message, tone = 'info', autoHideMs = 0) {
    clearTimeout(alertTimer);
    if (!message) {
      ui.alertBox.hidden = true;
      ui.alertBox.textContent = '';
      return;
    }
    ui.alertBox.dataset.tone = tone;
    ui.alertBox.textContent = message;
    ui.alertBox.hidden = false;
    if (autoHideMs > 0) {
      alertTimer = window.setTimeout(() => {
        if (isInspectable) {
          ui.alertBox.hidden = true;
        }
      }, autoHideMs);
    }
  }

  function renderLegend() {
    const items = Config.getLegendForMode(currentSettings.mode);
    while (ui.legendStrip.firstChild) {
      ui.legendStrip.removeChild(ui.legendStrip.firstChild);
    }
    const frag = document.createDocumentFragment();
    for (const item of items) {
      const chip = document.createElement('span');
      chip.className = 'legend-item';

      const swatch = document.createElement('span');
      swatch.className = 'legend-swatch';
      swatch.dataset.color = item.key;

      const label = document.createElement('span');
      label.textContent = currentSettings.uiLang === 'en' ? item.labelEn : item.labelFa;

      chip.appendChild(swatch);
      chip.appendChild(label);
      frag.appendChild(chip);
    }
    ui.legendStrip.appendChild(frag);
  }

  function renderStatusStrip() {
    if (!isInspectable) {
      ui.statusPill.dataset.state = 'restricted';
      ui.statusText.textContent = t('statusRestricted');
      ui.liveCounter.hidden = true;
      return;
    }

    const shortHost = currentHost.length > 24 ? `${currentHost.slice(0, 22)}…` : currentHost;
    if (isActive) {
      ui.statusPill.dataset.state = 'active';
      ui.statusText.textContent = t('statusActive', { host: shortHost });
      if (currentStats) {
        const parts = [];
        if (currentSettings.detectOverflow && currentStats.overflowCount > 0) {
          parts.push(t('statsOverflow', { count: currentStats.overflowCount }));
          ui.liveCounter.dataset.overflow = 'true';
        } else {
          ui.liveCounter.dataset.overflow = 'false';
          if (currentSettings.showZIndex && currentStats.zIndexCount > 0) {
            parts.push(t('statsZIndex', { count: currentStats.zIndexCount }));
          } else {
            parts.push(t('statsElements', { count: currentStats.elementCount }));
          }
        }
        ui.liveCounter.textContent = parts.join(' · ');
        ui.liveCounter.hidden = false;
      } else {
        ui.liveCounter.hidden = true;
      }
    } else {
      ui.statusPill.dataset.state = 'idle';
      ui.statusText.textContent = t('statusReady', { host: shortHost });
      ui.liveCounter.hidden = true;
    }
  }

  function renderLanguage() {
    const isFa = currentSettings.uiLang === 'fa';
    document.documentElement.lang = isFa ? 'fa' : 'en';
    document.documentElement.dir = isFa ? 'rtl' : 'ltr';

    ui.langToggle.textContent = isFa ? 'EN' : 'فا';
    ui.langToggle.title = t('langSwitchTitle');
    ui.themeToggle.title = t('themeSwitchTitle');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) {
        el.textContent = t(key);
      }
    });

    renderModeChip();
    renderLegend();
    renderMasterSwitch();
    renderStatusStrip();

    if (!isInspectable && restrictedReason) {
      showAlert(
        restrictedReason === 'store' ? t('alertRestrictedStore') : t('alertRestrictedProtocol'),
        'warning'
      );
    }
  }

  function renderModeChip() {
    const keyMap = {
      depth: 'modeChipDepth',
      semantic: 'modeChipSemantic',
      wireframe: 'modeChipWireframe'
    };
    ui.modeChip.textContent = t(keyMap[currentSettings.mode] || 'modeChipDepth');
  }

  function renderMasterSwitch() {
    ui.masterToggle.disabled = !isInspectable;
    ui.masterToggle.dataset.enabled = String(isActive);
    ui.masterToggle.setAttribute('aria-checked', String(isActive));
    ui.toggleBadge.dataset.on = String(isActive);
    ui.toggleBadge.textContent = isActive ? t('statusOn') : t('statusOff');
  }

  function renderMiniToggle(btn, enabled) {
    btn.dataset.enabled = String(enabled);
    btn.setAttribute('aria-checked', String(enabled));
  }

  function renderControls() {
    const buttons = ui.modeSegmented.querySelectorAll('.seg-btn');
    buttons.forEach((btn) => {
      const selected = btn.dataset.value === currentSettings.mode;
      btn.setAttribute('aria-checked', String(selected));
      btn.tabIndex = selected ? 0 : -1;
    });

    renderModeChip();
    renderLegend();

    ui.outlineWidth.value = String(currentSettings.outlineWidth);
    ui.outlineWidthValue.textContent = `${currentSettings.outlineWidth}px`;

    const isWireframe = currentSettings.mode === 'wireframe';
    ui.fillOpacity.disabled = isWireframe;
    ui.opacityGroup.classList.toggle('is-disabled', isWireframe);
    ui.fillOpacity.value = String(currentSettings.fillOpacity);
    ui.fillOpacityValue.textContent = isWireframe ? '0%' : `${currentSettings.fillOpacity}%`;

    renderMiniToggle(ui.optHover, currentSettings.hoverInspector);
    renderMiniToggle(ui.optZIndex, currentSettings.showZIndex);
    renderMiniToggle(ui.optOverflow, currentSettings.detectOverflow);
  }

  async function persistSettings(patch) {
    currentSettings = Config.normalizeSettings({ ...currentSettings, ...patch });
    try {
      await chrome.storage.local.set(currentSettings);
    } catch (err) {
      console.warn('[CSS Layout Hack] Storage write warning:', err);
    }
  }

  async function syncActiveTabIfEnabled() {
    if (!isInspectable || !isActive || currentTabId === null) return;
    try {
      const res = await chrome.runtime.sendMessage({
        type: 'CLH_UPDATE',
        tabId: currentTabId,
        settings: currentSettings
      });
      if (res && res.ok) {
        isActive = Boolean(res.active);
        currentStats = res.stats || null;
        renderMasterSwitch();
        renderStatusStrip();
      }
    } catch {
      // Ignore transient popup-close races
    }
  }

  async function toggleMaster() {
    if (!isInspectable || currentTabId === null) return;
    ui.masterToggle.disabled = true;

    try {
      const res = await chrome.runtime.sendMessage({
        type: isActive ? 'CLH_DISABLE' : 'CLH_ENABLE',
        tabId: currentTabId,
        settings: currentSettings
      });

      if (res && res.ok) {
        isActive = Boolean(res.active);
        currentStats = res.stats || null;
        showAlert('');
      } else {
        isActive = false;
        currentStats = null;
        const msg =
          res && res.reason === 'store'
            ? t('alertRestrictedStore')
            : res && res.error === 'restricted_url'
              ? t('alertRestrictedProtocol')
              : t('alertInjectionFailed');
        showAlert(msg, 'danger');
      }
    } catch {
      showAlert(t('alertInjectionFailed'), 'danger');
    } finally {
      renderMasterSwitch();
      renderStatusStrip();
    }
  }

  function bindEvents() {
    ui.masterToggle.addEventListener('click', toggleMaster);

    ui.langToggle.addEventListener('click', async () => {
      const nextLang = currentSettings.uiLang === 'fa' ? 'en' : 'fa';
      await persistSettings({ uiLang: nextLang });
      renderLanguage();
    });

    ui.themeToggle.addEventListener('click', async () => {
      const currentResolved = resolveTheme(currentSettings.uiTheme);
      const nextTheme = currentResolved === 'dark' ? 'light' : 'dark';
      await persistSettings({ uiTheme: nextTheme });
      applyTheme(nextTheme);
    });

    // Mode segmented control with arrow-key accessibility (WAI-ARIA Radio Group)
    const segButtons = Array.from(ui.modeSegmented.querySelectorAll('.seg-btn'));
    segButtons.forEach((btn, idx) => {
      btn.addEventListener('click', async () => {
        const nextMode = btn.dataset.value;
        if (nextMode === currentSettings.mode) return;
        await persistSettings({ mode: nextMode });
        renderControls();
        await syncActiveTabIfEnabled();
      });

      btn.addEventListener('keydown', (event) => {
        const isRtl = document.documentElement.dir === 'rtl';
        let delta = 0;
        if (event.key === 'ArrowRight') delta = isRtl ? -1 : 1;
        if (event.key === 'ArrowLeft') delta = isRtl ? 1 : -1;
        if (delta === 0) return;
        event.preventDefault();
        const nextIdx = (idx + delta + segButtons.length) % segButtons.length;
        segButtons[nextIdx].focus();
        segButtons[nextIdx].click();
      });
    });

    ui.outlineWidth.addEventListener('input', () => {
      const val = Config.normalizeOutlineWidth(ui.outlineWidth.value);
      ui.outlineWidthValue.textContent = `${val}px`;
    });

    ui.outlineWidth.addEventListener('change', async () => {
      await persistSettings({ outlineWidth: ui.outlineWidth.value });
      renderControls();
      await syncActiveTabIfEnabled();
    });

    ui.fillOpacity.addEventListener('input', () => {
      const val = Config.normalizeFillOpacity(ui.fillOpacity.value);
      ui.fillOpacityValue.textContent = `${val}%`;
    });

    ui.fillOpacity.addEventListener('change', async () => {
      await persistSettings({ fillOpacity: ui.fillOpacity.value });
      renderControls();
      await syncActiveTabIfEnabled();
    });

    const bindMiniSwitch = (btn, key) => {
      btn.addEventListener('click', async () => {
        const nextVal = !currentSettings[key];
        await persistSettings({ [key]: nextVal });
        renderControls();
        await syncActiveTabIfEnabled();
      });
    };

    bindMiniSwitch(ui.optHover, 'hoverInspector');
    bindMiniSwitch(ui.optZIndex, 'showZIndex');
    bindMiniSwitch(ui.optOverflow, 'detectOverflow');

    ui.resetAll.addEventListener('click', async () => {
      await persistSettings({
        mode: Config.DEFAULTS.mode,
        outlineWidth: Config.DEFAULTS.outlineWidth,
        fillOpacity: Config.DEFAULTS.fillOpacity,
        hoverInspector: Config.DEFAULTS.hoverInspector,
        showZIndex: Config.DEFAULTS.showZIndex,
        detectOverflow: Config.DEFAULTS.detectOverflow
      });
      renderControls();
      await syncActiveTabIfEnabled();
      if (isInspectable) {
        showAlert(t('alertResetDone'), 'success', 2200);
      }
    });
  }

  async function init() {
    try {
      const manifest = chrome.runtime.getManifest();
      if (manifest && manifest.version) {
        ui.versionBadge.textContent = `v${manifest.version}`;
      }
    } catch {
      // Keep fallback label
    }

    // Load persisted user preferences first
    try {
      const raw = await chrome.storage.local.get(Object.keys(Config.DEFAULTS));
      currentSettings = Config.normalizeSettings(raw);
    } catch {
      currentSettings = Config.normalizeSettings({});
    }

    applyTheme(currentSettings.uiTheme);
    renderControls();
    renderLanguage();
    bindEvents();

    // Query active tab in the CURRENT window (fixes v2.2.2 multi-window bug)
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab && typeof tab.id === 'number') {
        currentTabId = tab.id;
        const stateRes = await chrome.runtime.sendMessage({
          type: 'CLH_GET_STATE',
          tabId: tab.id
        });
        if (stateRes && stateRes.ok) {
          isInspectable = Boolean(stateRes.inspectable);
          isActive = Boolean(stateRes.active);
          currentHost = stateRes.host || '';
          restrictedReason = stateRes.reason || '';
          currentStats = stateRes.stats || null;
        }
      }
    } catch {
      isInspectable = false;
      isActive = false;
      restrictedReason = 'protocol';
    }

    renderMasterSwitch();
    renderStatusStrip();
    if (!isInspectable) {
      showAlert(
        restrictedReason === 'store' ? t('alertRestrictedStore') : t('alertRestrictedProtocol'),
        'warning'
      );
    }

    // Enable thumb transition only after initial state paint (no slide flash on open)
    requestAnimationFrame(() => {
      ui.masterToggle.classList.add('initialized');
    });
  }

  init();
})();
