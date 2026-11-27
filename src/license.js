// Pro license via Polar license keys. Polar's customer-portal endpoints allow
// CORS from any origin, so no host permission is needed.
import { POLAR_API, POLAR_ORG_ID, POLAR_BENEFIT_ID, LICENSE_GRACE_DAYS } from './config.js';

export class LicenseError extends Error {
  constructor(code, message) {
    super(message || code);
    this.code = code;
  }
}

export function isConfigured() {
  return !POLAR_ORG_ID.startsWith('REPLACE_');
}

async function post(path, body) {
  let res;
  try {
    res = await fetch(`${POLAR_API}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ organization_id: POLAR_ORG_ID, ...body }),
    });
  } catch {
    throw new LicenseError('network');
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    // empty body
  }
  if (res.ok) return data;
  if (res.status === 404) throw new LicenseError('invalid');
  if (res.status === 403 && /limit/i.test(JSON.stringify(data))) throw new LicenseError('limit');
  if (res.status === 403) throw new LicenseError('revoked');
  throw new LicenseError('server', data?.detail ? JSON.stringify(data.detail) : res.statusText);
}

export async function getLicense() {
  const { license } = await chrome.storage.local.get('license');
  return license || null;
}

// Pure check used by isPro and unit tests.
export function licenseActive(license, now = Date.now()) {
  if (!license || license.status !== 'granted') return false;
  if (license.expiresAt && Date.parse(license.expiresAt) < now) return false;
  return now - (license.checkedAt || 0) < LICENSE_GRACE_DAYS * 86_400_000;
}

export async function isPro() {
  return licenseActive(await getLicense());
}

function browserLabel() {
  const ua = navigator.userAgent;
  const name = /Edg\//.test(ua) ? 'Edge' : /Brave/.test(ua) ? 'Brave' : 'Chrome';
  const os = /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'device';
  return `${name} on ${os}`;
}

export async function activate(rawKey) {
  const key = rawKey.trim();
  if (!key) throw new LicenseError('invalid');
  // Check the key belongs to Imgform before using up an activation slot.
  const check = await post('validate', { key, benefit_id: POLAR_BENEFIT_ID });
  if (check.benefit_id && check.benefit_id !== POLAR_BENEFIT_ID) throw new LicenseError('wrong_product');
  const act = await post('activate', { key, label: browserLabel() });
  const lic = act.license_key || {};
  if (lic.benefit_id && lic.benefit_id !== POLAR_BENEFIT_ID) throw new LicenseError('wrong_product');
  const license = {
    key,
    activationId: act.id,
    status: lic.status || 'granted',
    expiresAt: lic.expires_at || null,
    checkedAt: Date.now(),
  };
  await chrome.storage.local.set({ license });
  return license;
}

// Re-check with Polar; keeps the last good state if the network is down.
export async function revalidate() {
  const license = await getLicense();
  if (!license) return null;
  try {
    const v = await post('validate', { key: license.key, activation_id: license.activationId, benefit_id: POLAR_BENEFIT_ID });
    const next = { ...license, status: v.status || 'granted', expiresAt: v.expires_at || null, checkedAt: Date.now() };
    await chrome.storage.local.set({ license: next });
    return next;
  } catch (err) {
    if (err.code === 'invalid' || err.code === 'revoked') {
      const next = { ...license, status: 'revoked', checkedAt: Date.now() };
      await chrome.storage.local.set({ license: next });
      return next;
    }
    return license; // offline: grace period applies
  }
}

export async function deactivate() {
  const license = await getLicense();
  if (license?.activationId) {
    try {
      await post('deactivate', { key: license.key, activation_id: license.activationId });
    } catch {
      // still remove locally
    }
  }
  await chrome.storage.local.remove('license');
}
