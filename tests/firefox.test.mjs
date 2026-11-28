// End-to-end check of the Firefox build in real Firefox (via WebDriver BiDi).
// Usage: node tools/package.mjs firefox && node tests/firefox.test.mjs <path-to-firefox.exe> [outDir]
import { createServer } from 'node:http';
import { mkdirSync, existsSync, cpSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const firefox = process.argv[2];
const outDir = process.argv[3] || join(tmpdir(), 'imgform-firefox-out');
if (!firefox || !existsSync(firefox)) throw new Error('pass the path to firefox.exe');
const { version } = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const built = join(root, 'dist', `imgform-firefox-${version}`);
if (!existsSync(built)) throw new Error('run: node tools/package.mjs firefox');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const png = readFileSync(join(root, 'store/logo-300.png'));
const imgServer = createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'image/png' }); res.end(png); }).listen(0);
const imgBase = `http://127.0.0.1:${imgServer.address().port}`;
const pageUrl = 'http://localhost:9/gallery';

// Test copy: the user's "Allow all sites" click is simulated with host_permissions.
const ext = mkdtempSync(join(tmpdir(), 'imgform-ff-ext-'));
cpSync(built, ext, { recursive: true });
const m = JSON.parse(readFileSync(join(ext, 'manifest.json'), 'utf8'));
m.host_permissions = ['<all_urls>'];
writeFileSync(join(ext, 'manifest.json'), JSON.stringify(m));
// WebDriver may not navigate to moz-extension:// pages, so the test copy opens its own popup page.
writeFileSync(join(ext, 'src', 'background.js'), readFileSync(join(ext, 'src', 'background.js'), 'utf8') +
  "\nchrome.runtime.onInstalled.addListener(() => chrome.tabs.create({ url: chrome.runtime.getURL('popup/popup.html?test=1') }));\n");

const UUID = '6b1f7a0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b';
const downloads = join(outDir, 'dl');
rmSync(outDir, { recursive: true, force: true });
mkdirSync(downloads, { recursive: true });

const magic = (b) => (b[0] === 0x89 && b[1] === 0x50 ? 'png' : b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.toString('ascii', 8, 12) === 'WEBP' ? 'webp' : '?');
const waitFiles = async (n, ms = 15000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const f = readdirSync(downloads).filter((x) => !x.endsWith('.part'));
    if (f.length >= n) { await sleep(300); return readdirSync(downloads).filter((x) => !x.endsWith('.part')); }
    await sleep(200);
  }
  return readdirSync(downloads);
};

let failed = false;
const browser = await puppeteer.launch({
  browser: 'firefox',
  executablePath: firefox,
  headless: true,
  // Lets WebDriver run scripts inside moz-extension:// pages (test runs only).
  env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' },
  extraPrefsFirefox: {
    'extensions.webextensions.uuids': JSON.stringify({ 'imgform@dut516.github.io': UUID }),
    'browser.download.dir': downloads,
    'browser.download.folderList': 2,
    'browser.download.useDownloadDir': true,
    'browser.download.always_ask_before_handling_new_types': false,
    'browser.download.alwaysOpenPanel': false,
    'intl.locale.requested': 'en-US',
  },
});
try {
  const id = await browser.installExtension(ext);
  assert.equal(id, 'imgform@dut516.github.io');
  console.log('1. Firefox', await browser.version(), 'installed the add-on:', id);

  // The new tab can show up as about:blank to WebDriver until it is asked, so ask each page where it is.
  let page = null;
  for (let i = 0; i < 30 && !page; i++) {
    await sleep(500);
    for (const p of await browser.pages()) {
      const href = await p.evaluate(() => location.href).catch((e) => 'ERR ' + e.message);
      if (i === 5) console.log('   page:', href.slice(0, 120));
      if (href.startsWith(`moz-extension://${UUID}/popup/`)) page = p;
    }
  }
  if (!page) throw new Error('extension page not found');
  await page.waitForSelector('#pitch');
  await sleep(500);
  const text = await page.evaluate(() => document.body.innerText);
  assert.ok(!/__MSG_|undefined/.test(text) && text.includes('Imgform'), text);
  const shot = await page.screenshot({ path: join(outDir, 'popup-firefox.png') }).then(() => 'screenshot saved', () => 'no screenshot (not allowed on extension pages)');
  console.log('2. popup renders with all strings;', shot);

  // Same code path as the right-click menu: background page fetches, converts and downloads.
  for (const [i, format] of ['png', 'jpg', 'webp'].entries()) {
    const res = await page.evaluate(async (pending) => {
      await chrome.storage.session.set({ pending });
      return chrome.runtime.sendMessage({ type: 'runPending' });
    }, { src: `${imgBase}/photo-${format}.png`, pageUrl, format });
    assert.ok(res?.ok, `runPending ${format}: ${JSON.stringify(res)}`);
    const files = await waitFiles(i + 1);
    assert.ok(files.includes(`photo-${format}.${format}`), files.join(','));
  }
  for (const f of readdirSync(downloads)) assert.equal(magic(readFileSync(join(downloads, f))), f.split('.').pop(), f);
  console.log('3. cross-origin image saved as real PNG, JPG, WebP:', readdirSync(downloads).sort().join(', '));

  // Free subfolder option.
  await page.evaluate(() => chrome.runtime.sendMessage({ type: 'saveSettings', settings: { folder: 'Pics/{site}' } }));
  await page.evaluate(async (pending) => { await chrome.storage.session.set({ pending }); return chrome.runtime.sendMessage({ type: 'runPending' }); },
    { src: `${imgBase}/sub.png`, pageUrl, format: 'png' });
  const end = Date.now() + 10000;
  while (Date.now() < end && !existsSync(join(downloads, 'Pics', 'localhost', 'sub.png'))) await sleep(200);
  assert.ok(existsSync(join(downloads, 'Pics', 'localhost', 'sub.png')), 'subfolder');
  console.log('4. subfolder setting works: Pics/localhost/sub.png');

  // Pro gate stays closed without a key.
  const gate = await page.evaluate(() => chrome.runtime.sendMessage({ type: 'saveAll', srcs: ['x'], pageUrl: 'http://a', format: 'png' }));
  assert.equal(gate.ok, false);
  console.log('5. save-all is refused without Pro:', gate.code);
} catch (err) {
  failed = true;
  console.error('FAIL', err);
} finally {
  await browser.close();
  imgServer.close();
}
console.log(failed ? 'firefox test FAILED' : 'firefox test passed', '→', outDir);
process.exit(failed ? 1 : 0);
