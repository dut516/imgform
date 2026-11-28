// Builds the store zips with only the files the extension needs.
//   node tools/package.mjs           -> dist/imgform-<version>.zip          (Chrome / Edge)
//   node tools/package.mjs firefox   -> dist/imgform-firefox-<version>.zip  (Firefox Add-ons)
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2] === 'firefox' ? 'firefox' : 'chrome';
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const { version } = manifest;

// Firefox: background page instead of a service worker, a fixed add-on id, and the
// data-collection declaration Firefox Add-ons requires for new extensions (we collect nothing).
export function firefoxManifest(m) {
  const out = structuredClone(m);
  out.background = { scripts: [m.background.service_worker], type: m.background.type };
  delete out.minimum_chrome_version;
  out.browser_specific_settings = {
    gecko: {
      id: 'imgform@dut516.github.io',
      strict_min_version: '128.0',
      data_collection_permissions: { required: ['none'] },
    },
  };
  return out;
}

const dist = join(root, 'dist');
const name = target === 'firefox' ? `imgform-firefox-${version}` : `imgform-${version}`;
const stage = join(dist, name);
rmSync(stage, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });
for (const d of ['manifest.json', 'src', 'popup', 'icons', '_locales', 'LICENSE']) {
  cpSync(join(root, d), join(stage, d), { recursive: true });
}
if (target === 'firefox') writeFileSync(join(stage, 'manifest.json'), JSON.stringify(firefoxManifest(manifest), null, 2) + '\n');
const zip = join(dist, `${name}.zip`);
rmSync(zip, { force: true });
// Build the zip with forward-slash entry names (Windows Compress-Archive writes
// backslashes, which the stores can reject).
const ps = `
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$stage = '${stage}'
$zip = [System.IO.Compression.ZipFile]::Open('${zip}', 'Create')
Get-ChildItem -Path $stage -Recurse -File | ForEach-Object {
  $name = $_.FullName.Substring($stage.Length + 1).Replace('\\', '/')
  [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $name, 'Optimal')
}
$zip.Dispose()`;
execFileSync('powershell', ['-NoProfile', '-Command', ps], { stdio: 'inherit' });
if (!existsSync(zip)) throw new Error('zip not created');
console.log('created', zip);
