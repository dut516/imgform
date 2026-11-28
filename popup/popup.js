const t = (k, s) => chrome.i18n.getMessage(k, s) || k;
const $ = (id) => document.getElementById(id);
const ALL = { origins: ['<all_urls>'] };
const send = (type, extra = {}) => chrome.runtime.sendMessage({ type, ...extra });
const params = new URLSearchParams(location.search);
if (params.get('need')) document.body.classList.add('page');

document.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
document.documentElement.lang = chrome.i18n.getUILanguage();

let state = null;

function errText(code) {
  return t({ permission: 'errPermission', decode: 'errDecode', encode: 'errEncode' }[code] || 'errFetch');
}

async function load() {
  const res = await send('status');
  state = res.result;
  const s = state.settings;
  $('badge').classList.toggle('hidden', !state.pro);
  $('permBox').classList.toggle('hidden', state.allSites);
  $('permOk').classList.toggle('hidden', !state.allSites);
  $('saveAs').checked = !!s.saveAs;
  $('folder').value = s.folder || '';
  $('folder').placeholder = t('folderPlaceholder');
  $('quality').value = s.quality;
  $('qOut').textContent = s.quality;
  $('resizeMode').value = s.resizeMode;
  $('resizeValue').value = s.resizeValue;
  $('resizeValue').classList.toggle('hidden', s.resizeMode === 'none');
  $('template').value = s.template;
  $('batchMin').value = s.batchMin;
  document.querySelector('.pro-area').classList.toggle('locked', !state.pro);
  if (state.pro || params.get('open') === 'pro') $('proArea').open = true;
  $('lockNote').classList.toggle('hidden', state.pro);
  $('buyBox').classList.toggle('hidden', state.pro);
  $('proBox').classList.toggle('hidden', !state.pro);
  $('keyShort').textContent = state.licenseKey || '';
  $('pitch').textContent = t('proPitch', [state.price]);
  $('buy').href = state.buyUrl;
  $('buy').classList.toggle('hidden', !state.configured);
  $('source').href = state.source;
  if (state.lastError) {
    $('err').textContent = errText(state.lastError.code);
    $('err').classList.remove('hidden');
  }
}

async function saveSetting(patch) {
  await send('saveSettings', { settings: patch });
}

function proGuard(e) {
  if (state?.pro) return false;
  e?.preventDefault?.();
  $('keyMsg').textContent = t('proRequired');
  $('key').focus();
  return true;
}

$('saveAs').onchange = () => saveSetting({ saveAs: $('saveAs').checked });
$('folder').onchange = () => saveSetting({ folder: $('folder').value.trim() });
$('quality').oninput = () => { $('qOut').textContent = $('quality').value; };
$('quality').onchange = (e) => { if (proGuard(e)) return load(); saveSetting({ quality: Number($('quality').value) }); };
$('resizeMode').onchange = (e) => {
  if (proGuard(e)) return load();
  const mode = $('resizeMode').value;
  const value = mode === 'percent' ? 50 : mode === 'max' ? 1920 : 100;
  $('resizeValue').value = value;
  $('resizeValue').classList.toggle('hidden', mode === 'none');
  saveSetting({ resizeMode: mode, resizeValue: value });
};
$('resizeValue').onchange = (e) => { if (proGuard(e)) return load(); saveSetting({ resizeValue: Number($('resizeValue').value) || 100 }); };
$('template').onchange = (e) => { if (proGuard(e)) return load(); saveSetting({ template: $('template').value.trim() || '{name}' }); };
$('batchMin').onchange = () => saveSetting({ batchMin: Number($('batchMin').value) || 0 });
['quality', 'resizeMode', 'resizeValue', 'template'].forEach((id) => $(id).addEventListener('focus', () => { if (!state?.pro) $('keyMsg').textContent = t('proRequired'); }));

$('permBtn').onclick = async () => {
  const granted = await chrome.permissions.request(ALL);
  if (!granted) return;
  $('err').classList.add('hidden');
  await send('clearError');
  const res = await send('runPending');
  if (res?.ok && res.result) $('permOk').textContent = t('pendingSaved', [res.result]);
  await load();
  $('permOk').classList.remove('hidden');
};

document.querySelectorAll('[data-batch]').forEach((b) => {
  b.onclick = async (e) => {
    if (proGuard(e)) return;
    if (!(await chrome.permissions.contains(ALL)) && !(await chrome.permissions.request(ALL))) return;
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const min = Number($('batchMin').value) || 0;
    let srcs = [];
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        args: [min],
        func: (minPx) => Array.from(document.images)
          .filter((i) => i.naturalWidth >= minPx && i.naturalHeight >= minPx)
          .map((i) => i.currentSrc || i.src)
          .filter((u) => u && !u.startsWith('blob:')),
      });
      srcs = results.flatMap((r) => r.result || []);
    } catch {
      $('batchMsg').textContent = t('batchBlocked');
      return;
    }
    if (!srcs.length) { $('batchMsg').textContent = t('batchNone'); return; }
    $('batchMsg').textContent = t('batchWorking', [String(new Set(srcs).size)]);
    const res = await send('saveAll', { srcs, pageUrl: tab.url, format: b.dataset.batch });
    $('batchMsg').textContent = res?.ok ? t('batchDone', [String(res.result.ok), String(res.result.failed)]) : errText(res?.code);
  };
});

$('activate').onclick = async () => {
  $('keyMsg').textContent = '…';
  const res = await send('activateLicense', { key: $('key').value });
  if (res?.ok) { $('keyMsg').textContent = ''; $('key').value = ''; return load(); }
  $('keyMsg').textContent = t({ invalid: 'licInvalid', network: 'licNetwork', limit: 'licLimit', revoked: 'licRevoked', wrong_product: 'licWrong' }[res?.code] || 'licServer');
};
$('deactivate').onclick = async () => { await send('deactivateLicense'); load(); };

if (params.get('need') === 'permission') $('permBox').scrollIntoView();
load();
