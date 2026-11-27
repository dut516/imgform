// Builds store screenshots (1280x800) and promo tile (440x280) in en/ko.
// The popup images are real captures of the extension; the page around them is a demo page.
import { cpSync, mkdtempSync, mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'store');
mkdirSync(join(out, 'screenshots'), { recursive: true });
const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const b64 = (buf) => buf.toString('base64');
const icon = `data:image/png;base64,${b64(readFileSync(join(root, 'icons/icon128.png')))}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const T = {
  en: {
    s1: ['Right-click any image.', 'Save it as PNG, JPG or WebP.'],
    s2: ['Converted on your device.', 'Nothing is uploaded. No account, no tracking.'],
    s3: ['Pro: quality, size, file names, save-all', 'One-time payment. Works offline.'],
    menu: ['Open image in new tab', 'Save image as…', 'Copy image', 'Copy image address'],
    sub: 'Save image as PNG / JPG / WebP',
    article: ['Weekend in Lisbon', 'Tiled streets, yellow trams and the best pastries in town.'],
    files: ['Downloads', 'Imgform', 'travel-blog.com'],
    promo: ['Save any image as', 'PNG · JPG · WebP'],
    b2: ['Images are read and converted inside your browser', 'Open source: check exactly what it does', 'Only permission it asks for: reading images'],
  },
  ko: {
    s1: ['이미지를 우클릭하고', 'PNG·JPG·WebP로 바로 저장하세요.'],
    s2: ['변환은 내 기기 안에서만.', '업로드 없음, 회원가입 없음, 추적 없음.'],
    s3: ['Pro: 화질·크기·파일 이름·전부 저장', '한 번 결제. 인터넷 없이도 동작.'],
    menu: ['새 탭에서 이미지 열기', '다른 이름으로 이미지 저장…', '이미지 복사', '이미지 주소 복사'],
    sub: 'PNG·JPG·WebP로 이미지 저장',
    article: ['리스본에서 보낸 주말', '타일 깔린 골목, 노란 트램, 그리고 에그타르트.'],
    files: ['다운로드', 'Imgform', 'travel-blog.com'],
    promo: ['어떤 이미지든', 'PNG · JPG · WebP로 저장'],
    b2: ['이미지를 브라우저 안에서 읽고 변환', '소스 코드 공개: 무엇을 하는지 직접 확인', '요청 권한은 이미지 읽기뿐'],
  },
};

// A simple scenic picture drawn in SVG for the demo page.
const scene = `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb36b"/><stop offset="1" stop-color="#ffe3b8"/></linearGradient></defs><rect width="640" height="400" fill="url(#s)"/><circle cx="470" cy="120" r="46" fill="#fff2c4"/><path d="M0 300 L120 200 L220 270 L340 160 L470 260 L560 210 L640 250 L640 400 L0 400Z" fill="#e0794f"/><path d="M0 340 L160 270 L300 330 L420 280 L640 330 L640 400 L0 400Z" fill="#b44e3a"/><rect x="250" y="300" width="70" height="40" rx="6" fill="#f6c84c"/><rect x="258" y="308" width="16" height="14" fill="#fff8de"/><rect x="282" y="308" width="16" height="14" fill="#fff8de"/></svg>`).toString('base64')}`;

const css = `*{box-sizing:border-box}body{margin:0;width:1280px;height:800px;font-family:"Segoe UI","Malgun Gothic",system-ui,sans-serif;background:#eef1ff;color:#1d2129;overflow:hidden}
.hero{position:absolute;left:60px;top:60px;width:520px}.hero h1{font-size:46px;line-height:1.15;margin:18px 0 10px;letter-spacing:-.5px}.hero p{font-size:24px;color:#4a5160;margin:0}
.brand{display:flex;align-items:center;gap:12px;font-weight:700;font-size:24px}.brand img{width:48px;height:48px}
.win{position:absolute;background:#fff;border-radius:14px;box-shadow:0 20px 60px rgba(30,40,90,.18);overflow:hidden}
.bar{height:40px;background:#f1f3f6;display:flex;align-items:center;padding:0 14px;gap:8px}.dot{width:11px;height:11px;border-radius:50%;background:#d6d9de}.url{margin-left:12px;flex:1;height:26px;border-radius:13px;background:#fff;font-size:13px;color:#6b7280;display:flex;align-items:center;padding:0 12px}
.menu{position:absolute;background:#fff;border:1px solid #dadce0;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:6px 0;font-size:15px;min-width:270px}.menu div{padding:7px 18px;display:flex;justify-content:space-between;gap:20px}.menu .on{background:#e8ecff}.menu hr{border:0;border-top:1px solid #e3e6eb;margin:5px 0}.menu img{width:16px;height:16px;margin-right:8px;vertical-align:-3px}
ul{list-style:none;padding:0;margin:26px 0 0;font-size:21px}li{margin:12px 0;padding-left:34px;position:relative}li:before{content:"✓";position:absolute;left:0;color:#3d5afe;font-weight:800}
.files{font-size:16px}.files .row{display:flex;gap:12px;align-items:center;padding:10px 16px;border-bottom:1px solid #eef0f3}.thumb{width:44px;height:30px;border-radius:4px;background:url(${scene}) center/cover}.tag{margin-left:auto;font-size:12px;font-weight:700;color:#3d5afe;background:#e8ecff;border-radius:6px;padding:2px 8px}`;

function page(body) {
  return `<!doctype html><meta charset="utf-8"><style>${css}</style>${body}`;
}

async function capturePopups(lang) {
  const ext = mkdtempSync(join(tmpdir(), 'imgform-assets-'));
  for (const d of ['manifest.json', 'src', 'popup', 'icons', '_locales']) cpSync(join(root, d), join(ext, d), { recursive: true });
  const browser = await puppeteer.launch({ executablePath: edge, headless: false, defaultViewport: null, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, `--lang=${lang}`, '--no-first-run'] });
  const swT = await browser.waitForTarget((t) => t.type() === 'service_worker' && t.url().includes('background.js'), { timeout: 15000 });
  const id = new URL(swT.url()).host;
  const sw = await swT.worker();
  const p = await browser.newPage();
  await p.setViewport({ width: 360, height: 900, deviceScaleFactor: 2 });
  await p.goto(`chrome-extension://${id}/popup/popup.html`);
  await p.waitForSelector('#pitch'); await sleep(500);
  const h1 = await p.evaluate(() => document.body.scrollHeight);
  const free = await p.screenshot({ clip: { x: 0, y: 0, width: 360, height: Math.min(h1, 560) } });
  await sw.evaluate(() => chrome.storage.local.set({ license: { key: 'IMGFORM-DEMO-KEY', activationId: 'x', status: 'granted', checkedAt: Date.now() } }));
  await sw.evaluate(() => chrome.storage.sync.set({ settings: { quality: 85, resizeMode: 'max', resizeValue: 1920, template: '{site}_{n}_{name}' } }));
  await p.reload(); await p.waitForSelector('#pitch'); await sleep(600);
  await p.evaluate(() => { document.getElementById('permBox').classList.add('hidden'); document.getElementById('permOk').classList.remove('hidden'); });
  const h2 = await p.evaluate(() => document.body.scrollHeight);
  const pro = await p.screenshot({ clip: { x: 0, y: 0, width: 360, height: Math.min(h2, 640) } });
  await browser.close();
  return { free: `data:image/png;base64,${b64(free)}`, pro: `data:image/png;base64,${b64(pro)}` };
}

async function render(browser, html, file, w = 1280, h = 800) {
  const p = await browser.newPage();
  await p.setViewport({ width: w, height: h });
  await p.setContent(html, { waitUntil: 'load' });
  await sleep(200);
  await p.screenshot({ path: file });
  await p.close();
}

const browser = await puppeteer.launch({ executablePath: edge, headless: true });
for (const lang of ['en', 'ko']) {
  const t = T[lang];
  const pop = await capturePopups(lang);
  const brand = `<div class="brand"><img src="${icon}">Imgform</div>`;
  const browserWin = `<div class="win" style="left:600px;top:90px;width:620px;height:600px"><div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="url">travel-blog.com/lisbon</span></div>
    <div style="padding:26px"><h2 style="margin:0 0 6px;font-size:26px">${t.article[0]}</h2><p style="margin:0 0 16px;color:#6b7280">${t.article[1]}</p><img src="${scene}" style="width:100%;border-radius:10px;display:block"></div></div>`;
  const menu = `<div class="menu" style="left:760px;top:330px">${t.menu.map((m, i) => `<div${i === 1 ? '' : ''}>${m}</div>`).join('')}<hr><div class="on"><span><img src="${icon}">${t.sub}</span><span>▸</span></div></div>
    <div class="menu" style="left:1072px;top:478px;min-width:120px"><div class="on">PNG</div><div>JPG</div><div>WebP</div></div>`;
  await render(browser, page(`<div class="hero">${brand}<h1>${t.s1[0]}<br>${t.s1[1]}</h1></div>${browserWin}${menu}`), join(out, 'screenshots', `${lang}-1.png`));
  await render(browser, page(`<div class="hero">${brand}<h1>${t.s2[0]}</h1><p>${t.s2[1]}</p><ul>${t.b2.map((x) => `<li>${x}</li>`).join('')}</ul></div>
    <div class="win" style="left:760px;top:70px;width:380px"><img src="${pop.free}" style="width:360px;display:block;margin:10px"></div>`), join(out, 'screenshots', `${lang}-2.png`));
  const names = ['travel-blog.com_001_tram.webp', 'travel-blog.com_002_azulejo.webp', 'travel-blog.com_003_pasteis.webp', 'travel-blog.com_004_sunset.webp'];
  await render(browser, page(`<div class="hero">${brand}<h1 style="font-size:40px">${t.s3[0]}</h1><p>${t.s3[1]}</p>
    <div class="win files" style="position:relative;margin-top:34px;width:520px"><div class="bar">📁 ${t.files.join(' › ')}</div>${names.map((n) => `<div class="row"><span class="thumb"></span>${n}<span class="tag">WebP</span></div>`).join('')}</div></div>
    <div class="win" style="left:760px;top:60px;width:380px"><img src="${pop.pro}" style="width:360px;display:block;margin:10px"></div>`), join(out, 'screenshots', `${lang}-3.png`));
  await render(browser, page(`<div style="width:440px;height:280px;background:linear-gradient(135deg,#3d5afe,#6f86ff);color:#fff;display:flex;flex-direction:column;justify-content:center;padding:0 34px;gap:10px">
    <div style="display:flex;align-items:center;gap:10px;font-weight:700;font-size:22px"><img src="${icon}" style="width:44px;height:44px;border-radius:10px;background:#fff">Imgform</div>
    <div style="font-size:24px;font-weight:700;line-height:1.25">${t.promo[0]}<br>${t.promo[1]}</div></div>`), join(out, `promo-440x280${lang === 'en' ? '' : '-' + lang}.png`), 440, 280);
  console.log('assets', lang);
}
await browser.close();
