// Imgform service worker: right-click menu, fetch -> convert -> download, save-all, Pro license.
// Images are read and converted inside the browser. The only outside call is the Polar
// license check, and only after the user enters a Pro key.
import { FORMATS, effectiveSettings, fileName, convertBlob, blobToDataUrl, ConvertError, siteName, folderPath } from './convert.js';
import * as license from './license.js';
import { BUY_URL, LICENSE_RECHECK_DAYS, BATCH_LIMIT, PRICE_LABEL, SOURCE_URL } from './config.js';

const t = (k, s) => chrome.i18n.getMessage(k, s) || k;
const ALL = { origins: ['<all_urls>'] };

function buildMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'imgform', title: t('menuParent'), contexts: ['image'] });
    for (const f of Object.keys(FORMATS)) {
      chrome.contextMenus.create({ id: `save-${f}`, parentId: 'imgform', title: t(`menu_${f}`), contexts: ['image'] });
    }
  });
}
chrome.runtime.onInstalled.addListener(buildMenus);
chrome.runtime.onStartup.addListener(buildMenus);

async function settings() {
  const { settings: saved } = await chrome.storage.sync.get('settings');
  return effectiveSettings(saved, await proActive());
}

async function proActive() {
  const lic = await license.getLicense();
  if (lic && Date.now() - (lic.checkedAt || 0) > LICENSE_RECHECK_DAYS * 86_400_000) await license.revalidate();
  return license.isPro();
}

// ---------- reading the image ----------
async function fetchInWorker(src) {
  const res = await fetch(src, { credentials: 'include' });
  if (!res.ok) throw new ConvertError('fetch', `HTTP ${res.status}`);
  return res.blob();
}

// Fallback: read the image from inside the page (works for blob: URLs and same-site images).
async function fetchInPage(tabId, frameId, src) {
  const [res] = await chrome.scripting.executeScript({
    target: { tabId, frameIds: [frameId || 0] },
    args: [src],
    func: async (u) => {
      try {
        const b = await (await fetch(u)).blob();
        return await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(null); r.readAsDataURL(b); });
      } catch { return null; }
    },
  });
  if (!res?.result) throw new ConvertError('fetch');
  return (await fetch(res.result)).blob();
}

async function readImage(src, tab, frameId) {
  if (/^data:/i.test(src)) return (await fetch(src)).blob();
  if (!/^blob:/i.test(src)) {
    try { return await fetchInWorker(src); } catch { /* try the page next */ }
  }
  if (tab?.id != null) {
    try { return await fetchInPage(tab.id, frameId, src); } catch { /* fall through */ }
  }
  throw new ConvertError(await chrome.permissions.contains(ALL) ? 'fetch' : 'permission');
}

// ---------- save one ----------
async function saveOne({ src, pageUrl, format, tab, frameId, index = 1, folder, s }) {
  const blob = await readImage(src, tab, frameId);
  const out = await convertBlob(blob, { format, ...s });
  const name = fileName({ template: s.template, url: src, pageUrl, format, index });
  const batch = folder != null;
  const dir = batch ? folder : folderPath(s.folder, pageUrl);
  // Chrome's service worker has no URL.createObjectURL, so it gets a data: URL.
  // Firefox runs this as a background page and does not download data: URLs, so it gets a blob: URL.
  const blobUrl = typeof URL.createObjectURL === 'function' ? URL.createObjectURL(out) : null;
  if (blobUrl) setTimeout(() => URL.revokeObjectURL(blobUrl), 120_000);
  await chrome.downloads.download({
    url: blobUrl || await blobToDataUrl(out),
    filename: dir ? `${dir}/${name}` : name,
    saveAs: batch ? false : s.saveAs,
    conflictAction: 'uniquify',
  });
  return name;
}

async function setError(code) {
  await chrome.storage.local.set({ lastError: code ? { code, at: Date.now() } : null });
  await chrome.action.setBadgeText({ text: code ? '!' : '' });
  if (code) await chrome.action.setBadgeBackgroundColor({ color: '#d4383a' });
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const m = /^save-(\w+)$/.exec(info.menuItemId);
  if (!m || !info.srcUrl) return;
  const job = { src: info.srcUrl, pageUrl: info.pageUrl || tab?.url, format: m[1], tab, frameId: info.frameId };
  try {
    await saveOne({ ...job, s: await settings() });
    await setError(null);
  } catch (err) {
    const code = err.code || 'fetch';
    await setError(code);
    if (code === 'permission') {
      // Remember the image and ask once for permission to read images from other sites.
      await chrome.storage.session.set({ pending: { src: job.src, pageUrl: job.pageUrl, format: job.format } });
      await chrome.tabs.create({ url: chrome.runtime.getURL('popup/popup.html?need=permission') });
    }
  }
});

// ---------- save all (Pro) ----------
async function saveAll({ srcs, pageUrl, format }) {
  const s = await settings();
  const folder = [folderPath(s.folder, pageUrl) || 'Imgform', siteName(pageUrl)].join('/');
  let ok = 0, failed = 0;
  const list = [...new Set(srcs)].slice(0, BATCH_LIMIT);
  for (let i = 0; i < list.length; i++) {
    try {
      await saveOne({ src: list[i], pageUrl, format, index: i + 1, folder, s: { ...s, template: s.template === '{name}' ? '{n}_{name}' : s.template } });
      ok++;
    } catch {
      failed++;
    }
  }
  return { ok, failed };
}

// ---------- messages from the popup ----------
const handlers = {
  async status() {
    const lic = await license.getLicense();
    const pro = await proActive();
    const { settings: saved } = await chrome.storage.sync.get('settings');
    const { lastError } = await chrome.storage.local.get('lastError');
    return {
      pro,
      configured: license.isConfigured() && !BUY_URL.startsWith('REPLACE'),
      licenseKey: lic?.key ? lic.key.slice(0, 8) + '…' : null,
      buyUrl: BUY_URL,
      price: PRICE_LABEL,
      source: SOURCE_URL,
      settings: { ...effectiveSettings(saved, true) },
      allSites: await chrome.permissions.contains(ALL),
      lastError: lastError || null,
    };
  },
  async saveSettings({ settings: next }) {
    const { settings: saved } = await chrome.storage.sync.get('settings');
    await chrome.storage.sync.set({ settings: { ...(saved || {}), ...next } });
    return true;
  },
  async clearError() {
    await setError(null);
    return true;
  },
  async runPending() {
    const { pending } = await chrome.storage.session.get('pending');
    if (!pending) return null;
    await chrome.storage.session.remove('pending');
    const name = await saveOne({ ...pending, s: await settings() });
    await setError(null);
    return name;
  },
  async saveAll(msg) {
    if (!(await proActive())) throw new Error('pro');
    return saveAll(msg);
  },
  async activateLicense({ key }) {
    await license.activate(key);
    return true;
  },
  async deactivateLicense() {
    await license.deactivate();
    return true;
  },
};

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  const h = handlers[msg?.type];
  if (!h) return false;
  h(msg).then((result) => reply({ ok: true, result }), (err) => reply({ ok: false, code: err.code || err.message }));
  return true;
});

// For tests: same code path as the menu, without the menu.
self.__imgformSave = (job) => settings().then((s) => saveOne({ ...job, s }));
