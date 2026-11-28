import test from 'node:test';
import assert from 'node:assert/strict';
import { baseName, siteName, fileName, targetSize, effectiveSettings, sanitize, folderPath, DEFAULTS } from '../src/convert.js';

test('baseName strips extension, query and decodes', () => {
  assert.equal(baseName('https://cdn.x.com/a/b/My%20Photo.webp?w=800'), 'My Photo');
  assert.equal(baseName('https://x.com/'), 'x.com');
  assert.equal(baseName('data:image/png;base64,AAAA'), 'image');
  assert.equal(baseName('blob:https://x.com/123'), 'image');
  assert.equal(baseName('not a url'), 'image');
});

test('sanitize removes characters Windows forbids', () => {
  assert.equal(sanitize('a/b:c*d?"e<f>g|h'), 'a_b_c_d_e_f_g_h');
  assert.equal(sanitize('..hidden.'), 'hidden');
});

test('fileName applies template tokens and extension', () => {
  const now = new Date(2026, 10, 28, 9, 5, 7);
  assert.equal(fileName({ url: 'https://a.com/cat.webp', format: 'png', now }), 'cat.png');
  assert.equal(fileName({ template: '{site}_{date}_{time}_{n}_{name}', url: 'https://a.com/cat.webp', pageUrl: 'https://www.blog.com/post', format: 'jpg', now, index: 7 }), 'blog.com_2026-11-28_090507_007_cat.jpg');
  assert.equal(fileName({ template: '///', url: 'https://a.com/cat.webp', format: 'webp' }), 'image.webp');
});

test('targetSize scales and never upscales with max', () => {
  assert.deepEqual(targetSize(1000, 500), { w: 1000, h: 500 });
  assert.deepEqual(targetSize(1000, 500, 'percent', 50), { w: 500, h: 250 });
  assert.deepEqual(targetSize(1000, 500, 'max', 400), { w: 400, h: 200 });
  assert.deepEqual(targetSize(300, 100, 'max', 400), { w: 300, h: 100 });
});

test('free plan ignores Pro-only settings', () => {
  const saved = { quality: 40, resizeMode: 'max', resizeValue: 500, template: '{site}', saveAs: true };
  const free = effectiveSettings(saved, false);
  assert.equal(free.quality, DEFAULTS.quality);
  assert.equal(free.resizeMode, 'none');
  assert.equal(free.template, '{name}');
  assert.equal(free.saveAs, true);
  const pro = effectiveSettings(saved, true);
  assert.equal(pro.quality, 40);
  assert.equal(pro.template, '{site}');
});

test('folderPath cleans each part and fills tokens', () => {
  const now = new Date(2026, 10, 28);
  assert.equal(folderPath('', 'https://a.com'), '');
  assert.equal(folderPath('Images/{site}', 'https://www.blog.com/p'), 'Images/blog.com');
  assert.equal(folderPath('../x\\{date}/', 'https://a.com', now), 'x/2026-11-28');
  assert.equal(folderPath('C:/Users/a', 'https://a.com'), 'C_/Users/a');
  assert.equal(folderPath('a/b/c/d/e/f/g', 'https://a.com'), 'a/b/c/d/e');
  assert.equal(folderPath('  /  / ', 'https://a.com'), '');
});
