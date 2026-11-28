// Pure helpers (file names, sizes, settings) plus the in-browser converter.
// Nothing here talks to a server.

export const FORMATS = {
  png: { mime: 'image/png', ext: 'png' },
  jpg: { mime: 'image/jpeg', ext: 'jpg' },
  webp: { mime: 'image/webp', ext: 'webp' },
};

export const DEFAULTS = {
  saveAs: false, // ask where to save each file
  quality: 92, // JPG/WebP, Pro
  resizeMode: 'none', // none | percent | max (Pro)
  resizeValue: 100,
  template: '{name}', // Pro
  batchMin: 100, // px, Pro
  jpgBackground: '#ffffff',
  folder: '', // subfolder inside Downloads, free; tokens {site} {date}
};

// Settings as they apply to the current plan: free users get the defaults for Pro-only options.
export function effectiveSettings(saved, pro) {
  const s = { ...DEFAULTS, ...(saved || {}) };
  if (!pro) {
    s.quality = DEFAULTS.quality;
    s.resizeMode = 'none';
    s.resizeValue = 100;
    s.template = DEFAULTS.template;
  }
  s.quality = clamp(Math.round(Number(s.quality) || DEFAULTS.quality), 10, 100);
  return s;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function sanitize(s) {
  return String(s ?? '')
    .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]+/g, '_')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 120);
}

// Readable base name from an image URL ("photo.webp?w=800" -> "photo").
export function baseName(url) {
  if (!url || /^(data|blob):/i.test(url)) return 'image';
  try {
    const u = new URL(url);
    let last = u.pathname.split('/').filter(Boolean).pop() || '';
    try { last = decodeURIComponent(last); } catch { /* keep raw */ }
    const stem = sanitize(last.replace(/\.[a-z0-9]{2,5}$/i, ''));
    return stem || sanitize(u.hostname.replace(/^www\./, '')) || 'image';
  } catch {
    return 'image';
  }
}

export function siteName(pageUrl) {
  try {
    return sanitize(new URL(pageUrl).hostname.replace(/^www\./, '')) || 'site';
  } catch {
    return 'site';
  }
}

const pad = (n) => String(n).padStart(2, '0');

// Template tokens: {name} {site} {date} {time} {n}
export function fileName({ template = '{name}', url, pageUrl, format, now = new Date(), index = 1 }) {
  const ext = (FORMATS[format] || FORMATS.png).ext;
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  let out = String(template || '{name}')
    .replace(/\{name\}/g, baseName(url))
    .replace(/\{site\}/g, siteName(pageUrl))
    .replace(/\{date\}/g, date)
    .replace(/\{time\}/g, time)
    .replace(/\{n\}/g, String(index).padStart(3, '0'));
  out = sanitize(out);
  if (!/[^_\s.-]/.test(out)) out = 'image';
  return `${out}.${ext}`;
}

// Subfolder inside Downloads from the user's setting ("Images/{site}" -> "Images/blog.com").
// Each part is cleaned; "..", empty parts and absolute paths are dropped. At most 5 levels.
export function folderPath(template, pageUrl, now = new Date()) {
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return String(template || '')
    .replace(/\{site\}/g, siteName(pageUrl))
    .replace(/\{date\}/g, date)
    .split(/[\\/]+/)
    .map((p) => sanitize(p))
    .filter((p) => p && p !== '..' && /[^_\s.-]/.test(p))
    .slice(0, 5)
    .join('/');
}

// Target size for the resize option. Never upscales with "max".
export function targetSize(w, h, mode = 'none', value = 100) {
  const v = Number(value) || 0;
  let scale = 1;
  if (mode === 'percent' && v > 0) scale = clamp(v, 1, 400) / 100;
  if (mode === 'max' && v > 0 && w > v) scale = v / w;
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
}

export class ConvertError extends Error {
  constructor(code, message) {
    super(message || code);
    this.code = code;
  }
}

// Decode any browser-readable image blob and re-encode it. Runs in the service worker.
export async function convertBlob(blob, { format, quality, resizeMode, resizeValue, jpgBackground }) {
  const f = FORMATS[format] || FORMATS.png;
  let bmp;
  try {
    bmp = await createImageBitmap(blob);
  } catch {
    throw new ConvertError('decode');
  }
  const { w, h } = targetSize(bmp.width, bmp.height, resizeMode, resizeValue);
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d');
  if (f.ext === 'jpg') {
    ctx.fillStyle = jpgBackground || '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const out = await canvas.convertToBlob(f.ext === 'png' ? { type: f.mime } : { type: f.mime, quality: quality / 100 });
  if (out.type !== f.mime) throw new ConvertError('encode');
  return out;
}

export async function blobToDataUrl(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
  return `data:${blob.type};base64,${btoa(bin)}`;
}
