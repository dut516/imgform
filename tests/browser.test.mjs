// End-to-end check in Edge: real conversion and download, permission flow, Pro gating, popup render.
// Usage: node tests/browser.test.mjs [outDir]
import { createServer } from 'node:http';
import { mkdirSync, existsSync, cpSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || join(tmpdir(), 'imgform-test-out');
mkdirSync(outDir, { recursive: true });
const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const png = readFileSync(join(root, 'store/logo-300.png'));
let exifJpg = null; // a JPEG with an EXIF block (camera + GPS-like text), built in step 1b
// Image host on its own origin, sending no CORS headers (like most CDNs).
const imgServer = createServer((req, res) => {
  if (req.url.startsWith('/exif') && exifJpg) { res.writeHead(200, { 'Content-Type': 'image/jpeg' }); return res.end(exifJpg); }
  if (req.url.startsWith('/photo')) { res.writeHead(200, { 'Content-Type': 'image/png' }); return res.end(png); }
  res.writeHead(404); res.end();
}).listen(0);
const imgBase = `http://127.0.0.1:${imgServer.address().port}`;
const pageServer = createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(`<title>Gallery</title><img src="${imgBase}/photo-one.png"><img src="${imgBase}/photo-two.png"><img src="${imgBase}/photo-one.png" width="20">`);
}).listen(0);
const pageUrl = `http://localhost:${pageServer.address().port}/gallery`;

function makeExt(withHosts) {
  const dir = mkdtempSync(join(tmpdir(), 'imgform-ext-'));
  for (const d of ['manifest.json', 'src', 'popup', 'icons', '_locales']) cpSync(join(root, d), join(dir, d), { recursive: true });
  if (withHosts) {
    const m = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
    m.host_permissions = ['<all_urls>']; // test stand-in for the user clicking "Allow"
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(m));
  }
  return dir;
}

async function launch(ext, downloads, lang = 'en') {
  // Real download prefs (CDP download overrides rename files, so set the profile instead).
  const profile = mkdtempSync(join(tmpdir(), 'imgform-profile-'));
  mkdirSync(join(profile, 'Default'), { recursive: true });
  writeFileSync(join(profile, 'Default', 'Preferences'), JSON.stringify({ download: { default_directory: downloads, prompt_for_download: false, directory_upgrade: true } }));
  const browser = await puppeteer.launch({
    executablePath: edge, headless: false, defaultViewport: null, userDataDir: profile,
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, '--no-first-run', `--lang=${lang}`, '--window-size=1100,800'],
  });
  const swT = await browser.waitForTarget((t) => t.type() === 'service_worker' && t.url().includes('background.js'), { timeout: 15000 });
  const sw = await swT.worker();
  for (let i = 0; i < 50 && (await sw.evaluate(() => typeof self.__imgformSave)) !== 'function'; i++) await sleep(100);
  return { browser, sw, id: new URL(swT.url()).host };
}

async function waitFor(dir, name, ms = 10000) {
  const end = Date.now() + ms;
  while (Date.now() < end && !existsSync(join(dir, name))) await sleep(200);
  await sleep(300);
  return listAll(dir);
}
async function waitFiles(dir, n, ms = 10000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const files = listAll(dir).filter((f) => !f.endsWith('.crdownload'));
    if (files.length >= n) return files;
    await sleep(200);
  }
  return listAll(dir);
}
function listAll(dir, pre = '') {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? listAll(join(dir, e.name), `${pre}${e.name}/`) : [`${pre}${e.name}`]));
}
const magic = (file) => {
  const b = readFileSync(file);
  if (b[0] === 0x89 && b[1] === 0x50) return 'png';
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpg';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return 'unknown';
};

let failed = false;
try {
  // 1) With permission: convert a cross-origin PNG into JPG and WebP.
  const dl1 = join(outDir, 'dl1'); rmSync(dl1, { recursive: true, force: true }); mkdirSync(dl1);
  let { browser, sw } = await launch(makeExt(true), dl1);
  for (const format of ['jpg', 'webp', 'png']) {
    await sw.evaluate((src, pageUrl, format) => self.__imgformSave({ src, pageUrl, format }), `${imgBase}/photo-one.png?w=300`, pageUrl, format);
  }
  let files = await waitFiles(dl1, 3);
  assert.deepEqual(files.sort(), ['photo-one.jpg', 'photo-one.png', 'photo-one.webp']);
  for (const f of files) assert.equal(magic(join(dl1, f)), f.split('.').pop(), `${f} has real ${f.split('.').pop()} bytes`);
  console.log('1. cross-origin PNG saved as real JPG, WebP, PNG:', files.join(', '));

  // 1b) EXIF/GPS metadata is not carried into the saved file (canvas re-encode).
  {
    const base = readFileSync(join(dl1, 'photo-one.jpg'));
    const marker = Buffer.from('IMGFORM-GPS-37.5665N-126.9780E');
    const tiff = Buffer.concat([Buffer.from([0x45,0x78,0x69,0x66,0,0,0x49,0x49,0x2a,0,8,0,0,0]), marker]);
    const len = Buffer.alloc(2); len.writeUInt16BE(tiff.length + 2);
    exifJpg = Buffer.concat([base.subarray(0, 2), Buffer.from([0xff, 0xe1]), len, tiff, base.subarray(2)]);
    assert.ok(exifJpg.includes(marker) && exifJpg.includes(Buffer.from('Exif')), 'test input carries EXIF');
    const dlx = join(outDir, 'dlx'); rmSync(dlx, { recursive: true, force: true });
    await sw.evaluate(() => chrome.storage.sync.set({ settings: { folder: 'exif-check' } }));
    for (const format of ['jpg', 'png', 'webp']) {
      await sw.evaluate((src, pageUrl, format) => self.__imgformSave({ src, pageUrl, format }), `${imgBase}/exif-photo.jpg`, pageUrl, format);
    }
    const out = (await waitFiles(join(dl1, 'exif-check'), 3)).sort();
    assert.deepEqual(out, ['exif-photo.jpg', 'exif-photo.png', 'exif-photo.webp']);
    for (const f of out) {
      const b = readFileSync(join(dl1, 'exif-check', f));
      assert.ok(!b.includes(marker), `${f}: GPS text removed`);
      assert.ok(!b.includes(Buffer.from([0x45,0x78,0x69,0x66,0])), `${f}: no EXIF block`);
    }
    console.log('1b. EXIF/GPS removed in JPG, PNG, WebP; free subfolder "exif-check/" used');
  }

  // 1c) Free subfolder setting with {site}; unsafe parts are dropped.
  await sw.evaluate(() => chrome.storage.sync.set({ settings: { folder: '../Pics/{site}' } }));
  await sw.evaluate((src, pageUrl) => self.__imgformSave({ src, pageUrl, format: 'png' }), `${imgBase}/photo-one.png`, pageUrl);
  files = await waitFor(dl1, 'Pics/localhost/photo-one.png');
  assert.ok(files.includes('Pics/localhost/photo-one.png'), 'subfolder with {site}: ' + files.join(','));
  console.log('1c. free subfolder "Pics/{site}" → Pics/localhost/photo-one.png');

  // 2) Free plan ignores a saved Pro template; Pro applies it, plus save-all into a site folder.
  await sw.evaluate(() => chrome.storage.sync.set({ settings: { template: '{site}_{name}', resizeMode: 'max', resizeValue: 100 } }));
  await sw.evaluate((src, pageUrl) => self.__imgformSave({ src, pageUrl, format: 'png' }), `${imgBase}/photo-two.png`, pageUrl);
  files = await waitFor(dl1, 'photo-two.png');
  assert.ok(files.includes('photo-two.png'), 'free plan uses {name}');
  await sw.evaluate(() => chrome.storage.local.set({ license: { key: 'IMGFORM-TEST', activationId: 'x', status: 'granted', checkedAt: Date.now() } }));
  await sw.evaluate((src, pageUrl) => self.__imgformSave({ src, pageUrl, format: 'png' }), `${imgBase}/photo-two.png`, pageUrl);
  files = await waitFor(dl1, 'localhost_photo-two.png');
  assert.ok(files.includes('localhost_photo-two.png'), 'Pro uses the template');
  const w = readFileSync(join(dl1, 'localhost_photo-two.png')).readUInt32BE(16);
  assert.equal(w, 100, 'Pro resize to max width 100');
  console.log('2. free ignores Pro template; Pro applies template and resize (width', w + ')');
  const pop = await browser.newPage();
  await pop.goto(`chrome-extension://${new URL(sw.url()).host}/popup/popup.html`);
  await pop.evaluate(() => chrome.storage.sync.set({ settings: {} }));
  const res = await pop.evaluate((a, b, pageUrl) => chrome.runtime.sendMessage({ type: 'saveAll', srcs: [a, b, a], pageUrl, format: 'webp' }), `${imgBase}/photo-one.png`, `${imgBase}/photo-two.png`, pageUrl);
  assert.deepEqual(res, { ok: true, result: { ok: 2, failed: 0 } });
  files = await waitFor(dl1, 'Imgform/localhost/002_photo-two.webp');
  assert.ok(files.includes('Imgform/localhost/001_photo-one.webp'), 'save-all folder and numbering');
  console.log('2b. Pro save-all: 2 unique images into Imgform/localhost/ as WebP');
  await browser.close();

  // 3) Without permission: cross-origin image reports "permission" so the popup can ask.
  const dl2 = join(outDir, 'dl2'); rmSync(dl2, { recursive: true, force: true }); mkdirSync(dl2);
  ({ browser, sw } = await launch(makeExt(false), dl2, 'ko'));
  const code = await sw.evaluate((src, pageUrl) => self.__imgformSave({ src, pageUrl, format: 'jpg' }).then(() => 'ok', (e) => e.code), `${imgBase}/photo-one.png`, pageUrl);
  assert.equal(code, 'permission');
  console.log('3. without permission: error code', code);
  await browser.close();

  // 4) Popup screenshots (free) in en and ko.
  for (const lang of ['en', 'ko']) {
    const dl = join(outDir, 'dl-' + lang); mkdirSync(dl, { recursive: true });
    const r = await launch(makeExt(false), dl, lang);
    const page = await r.browser.newPage();
    await page.setViewport({ width: 380, height: 760 });
    await page.goto(`chrome-extension://${r.id}/popup/popup.html`);
    await page.waitForSelector('#pitch');
    await sleep(600);
    const text = await page.evaluate(() => document.body.innerText);
    assert.ok(!/__MSG_|undefined/.test(text), 'all strings filled');
    await page.screenshot({ path: join(outDir, `popup-${lang}.png`), fullPage: true });
    console.log(`4. popup (${lang}) rendered, screenshot saved`);
    await r.browser.close();
  }
} catch (err) {
  failed = true;
  console.error('FAIL', err);
} finally {
  imgServer.close();
  pageServer.close();
}
console.log(failed ? 'browser test FAILED' : 'browser test passed', '→', outDir);
process.exit(failed ? 1 : 0);
