// Builds dist/imgform-<version>.zip with only the files the extension needs.
import { cpSync, mkdirSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));

const dist = join(root, 'dist');
const stage = join(dist, 'imgform');
rmSync(dist, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });
for (const d of ['manifest.json', 'src', 'popup', 'icons', '_locales', 'LICENSE']) {
  cpSync(join(root, d), join(stage, d), { recursive: true });
}
const zip = join(dist, `imgform-${version}.zip`);
// Build the zip with forward-slash entry names (Windows Compress-Archive writes
// backslashes, which the Chrome Web Store can reject).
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
