/*
 * CSS Layout Hack — Manifest V3 Service Worker
 * Privacy-first, zero unsolicited tabs, per-tab state & CSP-safe CSS injection lifecycle.
 */
importScripts('lib/config.js');

(() => {
  'use strict';

  const Config = self.__CLH_CONFIG__;
  const SESSION_KEY = 'clhTabStates';
  const BADGE_BG = '#ea580c'; // Rava Orange (--p-600)
  const BADGE_TEXT_COLOR = '#ffffff';

  // Fallback in-memory map if chrome.storage.session is unavailable in an older Chromium build
  let memoryTabStates = {};

  async function readTabStates() {
    try {
      if (chrome.storage && chrome.storage.session) {
        const res = await chrome.storage.session.get([SESSION_KEY]);
        const map = res && res[SESSION_KEY];
        if (map && typeof map === 'object') {
          memoryTabStates = map;
          return map;
        }
        return {};
      }
    } catch {
      // Fallback to memory map
    }
    return { ...memoryTabStates };
  }

  async function writeTabStates(map) {
    memoryTabStates = { ...map };
    try {
      if (chrome.storage && chrome.storage.session) {
        await chrome.storage.session.set({ [SESSION_KEY]: memoryTabStates });
      }
    } catch {
      // Ignore storage.session write errors on unsupported environments
    }
  }

  async function getStoredSettings() {
    try {
      const raw = await chrome.storage.local.get(Object.keys(Config.DEFAULTS));
      return Config.normalizeSettings(raw);
    } catch {
      return Config.normalizeSettings({});
    }
  }

  async function setTabBadge(tabId, active) {
    try {
      await chrome.action.setBadgeText({ tabId, text: active ? 'ON' : '' });
      if (active) {
        await chrome.action.setBadgeBackgroundColor({ tabId, color: BADGE_BG });
        if (typeof chrome.action.setBadgeTextColor === 'function') {
          await chrome.action.setBadgeTextColor({ tabId, color: BADGE_TEXT_COLOR });
        }
      }
    } catch {
      // Tab may have closed
    }
  }

  async function safeSendToTab(tabId, message) {
    try {
      return await chrome.tabs.sendMessage(tabId, message);
    } catch {
      return null;
    }
  }

  async function ensureContentEngine(tabId) {
    const ping = await safeSendToTab(tabId, { type: 'CLH_PING' });
    if (ping && ping.ok) return true;

    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['lib/config.js', 'content.js']
    });
    return true;
  }

  async function enableOnTab(tabId, rawSettings) {
    const tab = await chrome.tabs.get(tabId);
    const urlCheck = Config.inspectUrlStatus(tab && tab.url);
    if (!urlCheck.ok) {
      return { ok: false, error: 'restricted_url', reason: urlCheck.reason };
    }

    const settings = Config.normalizeSettings(rawSettings || (await getStoredSettings()));
    const nextCss = Config.buildLayoutCss(settings);
    const states = await readTabStates();
    const prev = states[String(tabId)];

    try {
      // Insert new CSS before removing old CSS to prevent any visual flash
      if (!prev || prev.appliedCss !== nextCss) {
        await chrome.scripting.insertCSS({
          target: { tabId },
          css: nextCss
        });
        if (prev && typeof prev.appliedCss === 'string' && prev.appliedCss.length > 0) {
          try {
            await chrome.scripting.removeCSS({
              target: { tabId },
              css: prev.appliedCss
            });
          } catch {
            // Previous CSS may already be gone
          }
        }
      }

      await ensureContentEngine(tabId);
      const statsRes = await safeSendToTab(tabId, {
        type: 'CLH_APPLY',
        settings
      });

      states[String(tabId)] = {
        active: true,
        appliedCss: nextCss
      };
      await writeTabStates(states);
      await setTabBadge(tabId, true);

      return {
        ok: true,
        active: true,
        stats: (statsRes && statsRes.stats) || null
      };
    } catch (err) {
      return {
        ok: false,
        error: 'injection_failed',
        message: err instanceof Error ? err.message : String(err)
      };
    }
  }

  async function disableOnTab(tabId) {
    const states = await readTabStates();
    const prev = states[String(tabId)];

    if (prev && typeof prev.appliedCss === 'string' && prev.appliedCss.length > 0) {
      try {
        await chrome.scripting.removeCSS({
          target: { tabId },
          css: prev.appliedCss
        });
      } catch {
        // Tab may have navigated or closed
      }
    }

    await safeSendToTab(tabId, { type: 'CLH_TEARDOWN' });

    delete states[String(tabId)];
    await writeTabStates(states);
    await setTabBadge(tabId, false);

    return { ok: true, active: false, stats: null };
  }

  async function getTabState(tabId) {
    let tab;
    try {
      tab = await chrome.tabs.get(tabId);
    } catch {
      return { ok: false, active: false, inspectable: false, reason: 'no_tab' };
    }

    const urlCheck = Config.inspectUrlStatus(tab.url);
    if (!urlCheck.ok) {
      return {
        ok: true,
        active: false,
        inspectable: false,
        reason: urlCheck.reason,
        host: ''
      };
    }

    const states = await readTabStates();
    const entry = states[String(tabId)];
    if (!entry || !entry.active) {
      return {
        ok: true,
        active: false,
        inspectable: true,
        reason: 'ok',
        host: urlCheck.host,
        stats: null
      };
    }

    // Verify live content engine is still present on this tab (handles bfcache / silent reloads)
    const live = await safeSendToTab(tabId, { type: 'CLH_GET_STATS' });
    if (!live || !live.active) {
      delete states[String(tabId)];
      await writeTabStates(states);
      await setTabBadge(tabId, false);
      return {
        ok: true,
        active: false,
        inspectable: true,
        reason: 'ok',
        host: urlCheck.host,
        stats: null
      };
    }

    return {
      ok: true,
      active: true,
      inspectable: true,
      reason: 'ok',
      host: urlCheck.host,
      stats: live.stats || null
    };
  }

  async function toggleTab(tabId) {
    const states = await readTabStates();
    const isActive = Boolean(states[String(tabId)] && states[String(tabId)].active);
    if (isActive) {
      return disableOnTab(tabId);
    }
    const settings = await getStoredSettings();
    return enableOnTab(tabId, settings);
  }

  // Lifecycle: migrate & sanitize defaults without opening unsolicited tabs
  chrome.runtime.onInstalled.addListener(async (details) => {
    try {
      const existing = await chrome.storage.local.get(null);
      const normalized = Config.normalizeSettings(existing);
      const patch = {};

      for (const [key, value] of Object.entries(normalized)) {
        if (existing[key] !== value) {
          patch[key] = value;
        }
      }

      // Remove deprecated v2 global toggle key so storage stays clean
      if (details.reason === 'update' && Object.prototype.hasOwnProperty.call(existing, 'buttonOn')) {
        await chrome.storage.local.remove(['buttonOn']);
      }

      if (Object.keys(patch).length > 0) {
        await chrome.storage.local.set(patch);
      }
    } catch (error) {
      console.warn('[CSS Layout Hack] Lifecycle initialization warning:', error);
    }
  });

  // Clean up per-tab state when a tab reloads/navigates or closes
  chrome.tabs.onRemoved.addListener(async (tabId) => {
    const states = await readTabStates();
    if (states[String(tabId)]) {
      delete states[String(tabId)];
      await writeTabStates(states);
    }
  });

  chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
    if (changeInfo.status === 'loading') {
      const states = await readTabStates();
      if (states[String(tabId)]) {
        delete states[String(tabId)];
        await writeTabStates(states);
        await setTabBadge(tabId, false);
      }
    }
  });

  // Keyboard shortcut: Alt+Shift+L toggles the active tab
  if (chrome.commands && chrome.commands.onCommand) {
    chrome.commands.onCommand.addListener(async (command) => {
      if (command !== 'toggle-layout-hack') return;
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab && typeof tab.id === 'number') {
          await toggleTab(tab.id);
        }
      } catch (error) {
        console.warn('[CSS Layout Hack] Command toggle warning:', error);
      }
    });
  }

  // Strict internal message router (only accepts messages from this extension)
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!sender || sender.id !== chrome.runtime.id) {
      return false;
    }
    if (!message || typeof message.type !== 'string') {
      return false;
    }

    const tabId = message.tabId;
    if (!Number.isInteger(tabId) || tabId < 0) {
      sendResponse({ ok: false, error: 'invalid_tab_id' });
      return false;
    }

    (async () => {
      try {
        switch (message.type) {
          case 'CLH_GET_STATE':
            sendResponse(await getTabState(tabId));
            break;
          case 'CLH_ENABLE':
            sendResponse(await enableOnTab(tabId, message.settings));
            break;
          case 'CLH_UPDATE': {
            const states = await readTabStates();
            if (states[String(tabId)] && states[String(tabId)].active) {
              sendResponse(await enableOnTab(tabId, message.settings));
            } else {
              sendResponse({ ok: true, active: false, stats: null });
            }
            break;
          }
          case 'CLH_DISABLE':
            sendResponse(await disableOnTab(tabId));
            break;
          case 'CLH_TOGGLE':
            sendResponse(await toggleTab(tabId));
            break;
          default:
            sendResponse({ ok: false, error: 'unknown_message_type' });
        }
      } catch (err) {
        sendResponse({
          ok: false,
          error: 'internal_error',
          message: err instanceof Error ? err.message : String(err)
        });
      }
    })();

    return true;
  });
})();
