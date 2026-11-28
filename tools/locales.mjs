// Single source for all UI text. Run: node tools/locales.mjs  ->  _locales/<lang>/messages.json
// "$1" placeholders become chrome.i18n substitutions. A literal dollar sign must be written "$$".
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const M = {
  extName: {
    en: 'Imgform – Save Image as PNG, JPG or WebP',
    ko: 'Imgform – 이미지를 PNG·JPG·WebP로 저장',
    ja: 'Imgform – 画像をPNG・JPG・WebPで保存',
    es: 'Imgform – Guardar imagen como PNG, JPG o WebP',
  },
  extShortName: { en: 'Imgform', ko: 'Imgform', ja: 'Imgform', es: 'Imgform' },
  extDescription: {
    en: 'Right-click any image to save it as PNG, JPG or WebP. Free, unlimited, no account. Converted on your device, never uploaded.',
    ko: '이미지를 우클릭해 PNG·JPG·WebP로 저장하세요. 무료·무제한·가입 없음. 변환은 내 기기 안에서만, 업로드 없음.',
    ja: '画像を右クリックしてPNG・JPG・WebPで保存。無料・無制限・登録不要。変換は端末内だけ、アップロードなし。',
    es: 'Guarda cualquier imagen como PNG, JPG o WebP con clic derecho. Gratis, sin límites, sin cuenta. Se convierte en tu equipo.',
  },
  menuParent: { en: 'Save image as PNG / JPG / WebP', ko: 'PNG·JPG·WebP로 이미지 저장', ja: 'PNG・JPG・WebPで画像を保存', es: 'Guardar imagen como PNG / JPG / WebP' },
  menu_png: { en: 'PNG', ko: 'PNG', ja: 'PNG', es: 'PNG' },
  menu_jpg: { en: 'JPG', ko: 'JPG', ja: 'JPG', es: 'JPG' },
  menu_webp: { en: 'WebP', ko: 'WebP', ja: 'WebP', es: 'WebP' },
  tagline: {
    en: 'Right-click an image → Save image as PNG / JPG / WebP',
    ko: '이미지 우클릭 → PNG·JPG·WebP로 이미지 저장',
    ja: '画像を右クリック → PNG・JPG・WebPで画像を保存',
    es: 'Clic derecho → Guardar imagen como PNG / JPG / WebP',
  },
  permTitle: { en: 'Allow reading images from all sites', ko: '모든 사이트의 이미지 읽기 허용', ja: 'すべてのサイトの画像の読み込みを許可', es: 'Permitir leer imágenes de todos los sitios' },
  permBody: {
    en: 'Many images live on other domains (CDNs). This lets Imgform read the image you right-click. It is converted inside your browser and never uploaded.',
    ko: '많은 이미지가 다른 주소(CDN)에 있어요. 우클릭한 이미지를 읽으려면 이 권한이 필요합니다. 변환은 브라우저 안에서만 하고, 어디에도 올리지 않아요.',
    ja: '多くの画像は別のドメイン(CDN)にあります。右クリックした画像を読み込むために必要です。変換はブラウザ内だけで行い、どこにも送信しません。',
    es: 'Muchas imágenes están en otros dominios (CDN). Esto permite leer la imagen en la que haces clic derecho. Se convierte en tu navegador y nunca se sube.',
  },
  permBtn: { en: 'Allow', ko: '허용하기', ja: '許可する', es: 'Permitir' },
  permOk: { en: 'Images from all sites can be saved.', ko: '모든 사이트의 이미지를 저장할 수 있어요.', ja: 'すべてのサイトの画像を保存できます。', es: 'Ya puedes guardar imágenes de todos los sitios.' },
  pendingSaved: { en: 'Saved: $1', ko: '저장했어요: $1', ja: '保存しました: $1', es: 'Guardado: $1' },
  optSaveAs: { en: 'Ask where to save each file', ko: '저장할 위치를 매번 묻기', ja: '保存場所を毎回確認する', es: 'Preguntar dónde guardar cada archivo' },
  optFolder: { en: 'Save into a folder inside Downloads', ko: '다운로드 안의 폴더에 저장', ja: 'ダウンロード内のフォルダに保存', es: 'Guardar en una carpeta dentro de Descargas' },
  folderPlaceholder: { en: 'e.g. Images/{site}', ko: '예: 이미지/{site}', ja: '例: 画像/{site}', es: 'p. ej. Imágenes/{site}' },
  folderHelp: {
    en: 'Leave empty for Downloads itself. {site} = website, {date} = today. Photo metadata (EXIF, GPS location) is never copied into saved files.',
    ko: '비워 두면 다운로드 폴더에 바로 저장. {site} 사이트 이름, {date} 오늘 날짜. 사진 정보(EXIF·GPS 위치)는 저장 파일에 남지 않아요.',
    ja: '空欄ならダウンロードフォルダに直接保存。{site} サイト名、{date} 今日の日付。写真情報(EXIF・GPS位置)は保存ファイルに残りません。',
    es: 'Vacío = la propia carpeta Descargas. {site} = sitio web, {date} = hoy. Los metadatos de la foto (EXIF, ubicación GPS) nunca se copian.',
  },
  proOptions: { en: 'Pro options', ko: 'Pro 기능', ja: 'Pro機能', es: 'Opciones Pro' },
  proLocked: { en: 'Pro', ko: 'Pro 전용', ja: 'Pro専用', es: 'Solo Pro' },
  optQuality: { en: 'Quality for JPG and WebP:', ko: 'JPG·WebP 화질:', ja: 'JPG・WebPの画質:', es: 'Calidad de JPG y WebP:' },
  optResize: { en: 'Size', ko: '크기', ja: 'サイズ', es: 'Tamaño' },
  resizeNone: { en: 'Original size', ko: '원본 크기', ja: '元のサイズ', es: 'Tamaño original' },
  resizePercent: { en: 'Scale (%)', ko: '비율(%)', ja: '倍率(%)', es: 'Escala (%)' },
  resizeMax: { en: 'Max width (px)', ko: '최대 너비(px)', ja: '最大幅(px)', es: 'Ancho máximo (px)' },
  optTemplate: { en: 'File name', ko: '파일 이름', ja: 'ファイル名', es: 'Nombre de archivo' },
  templateHelp: {
    en: 'Use {name} {site} {date} {time} {n}',
    ko: '{name} 원래 이름, {site} 사이트, {date} 날짜, {time} 시각, {n} 번호',
    ja: '{name} 元の名前、{site} サイト、{date} 日付、{time} 時刻、{n} 番号',
    es: 'Usa {name} {site} {date} {time} {n}',
  },
  batchTitle: { en: 'Save all images on this page as', ko: '이 페이지의 이미지 전부 저장', ja: 'このページの画像をすべて保存', es: 'Guardar todas las imágenes de esta página como' },
  batchMin: { en: 'Skip images smaller than (px)', ko: '이보다 작은 이미지는 건너뛰기(px)', ja: 'これより小さい画像は除外(px)', es: 'Omitir imágenes menores de (px)' },
  batchNone: { en: 'No images found on this page.', ko: '이 페이지에서 이미지를 찾지 못했어요.', ja: 'このページに画像が見つかりません。', es: 'No se encontraron imágenes en esta página.' },
  batchBlocked: { en: 'This page can’t be read (browser pages and the web store are protected).', ko: '이 페이지는 읽을 수 없어요(브라우저 설정 화면과 웹 스토어는 보호됨).', ja: 'このページは読み込めません(ブラウザの設定画面やストアは保護されています)。', es: 'No se puede leer esta página (las páginas del navegador y la tienda están protegidas).' },
  batchWorking: { en: 'Saving $1 images…', ko: '이미지 $1개 저장 중…', ja: '画像$1枚を保存中…', es: 'Guardando $1 imágenes…' },
  batchDone: { en: 'Saved $1 · failed $2 (in a folder named after the site, inside Downloads)', ko: '$1개 저장 · 실패 $2개 (다운로드 안 사이트 이름 폴더)', ja: '$1枚保存 · 失敗$2枚 (ダウンロード内のサイト名フォルダ)', es: 'Guardadas $1 · fallidas $2 (en una carpeta con el nombre del sitio, en Descargas)' },
  proPitch: {
    en: 'Pro adds quality, resize, file names and save-all, for a one-time $1.',
    ko: 'Pro는 화질·크기 조절, 파일 이름 규칙, 페이지 이미지 전부 저장을 더합니다. 한 번 결제 $1.',
    ja: 'Proでは画質・サイズ調整、ファイル名ルール、ページ内の画像一括保存が使えます。買い切り$1。',
    es: 'Pro añade calidad, tamaño, nombres de archivo y guardar todo, con un pago único de $1.',
  },
  proRequired: { en: 'This is a Pro option. Enter a license key below.', ko: 'Pro 기능이에요. 아래에 라이선스 키를 넣어 주세요.', ja: 'Pro機能です。下にライセンスキーを入力してください。', es: 'Es una opción Pro. Introduce una clave de licencia abajo.' },
  buyBtn: { en: 'Get Pro', ko: 'Pro 구매', ja: 'Proを購入', es: 'Obtener Pro' },
  keyLabel: { en: 'License key', ko: '라이선스 키', ja: 'ライセンスキー', es: 'Clave de licencia' },
  activateBtn: { en: 'Activate', ko: '등록', ja: '登録', es: 'Activar' },
  proActive: { en: 'Pro is active.', ko: 'Pro가 켜져 있어요.', ja: 'Proが有効です。', es: 'Pro está activo.' },
  deactivateBtn: { en: 'Remove key from this browser', ko: '이 브라우저에서 키 지우기', ja: 'このブラウザからキーを削除', es: 'Quitar la clave de este navegador' },
  licInvalid: { en: 'That key wasn’t found. Check for typos.', ko: '키를 찾지 못했어요. 오타를 확인해 주세요.', ja: 'キーが見つかりません。入力ミスを確認してください。', es: 'No se encontró la clave. Revisa si hay errores.' },
  licNetwork: { en: 'Couldn’t reach the license server. Try again.', ko: '라이선스 서버에 연결하지 못했어요. 다시 시도해 주세요.', ja: 'ライセンスサーバーに接続できません。もう一度お試しください。', es: 'No se pudo conectar con el servidor de licencias. Inténtalo de nuevo.' },
  licLimit: { en: 'This key is already active on too many browsers. Remove it from one first.', ko: '이 키를 너무 많은 브라우저에서 쓰고 있어요. 한 곳에서 먼저 지워 주세요.', ja: 'このキーは使用中のブラウザが多すぎます。先に1つから削除してください。', es: 'Esta clave ya está activa en demasiados navegadores. Quítala de uno primero.' },
  licRevoked: { en: 'This key is no longer valid.', ko: '더 이상 쓸 수 없는 키예요.', ja: 'このキーは無効になっています。', es: 'Esta clave ya no es válida.' },
  licWrong: { en: 'This key is for a different product.', ko: '다른 제품의 키예요.', ja: '別の製品のキーです。', es: 'Esta clave es de otro producto.' },
  licServer: { en: 'Something went wrong. Try again later.', ko: '문제가 생겼어요. 잠시 후 다시 시도해 주세요.', ja: '問題が発生しました。しばらくしてからお試しください。', es: 'Algo salió mal. Inténtalo más tarde.' },
  errPermission: { en: 'That image is on another site. Allow reading images from all sites above, then try again.', ko: '다른 사이트에 있는 이미지예요. 위에서 모든 사이트의 이미지 읽기를 허용한 뒤 다시 해 보세요.', ja: '別のサイトの画像です。上ですべてのサイトの画像の読み込みを許可してから、もう一度お試しください。', es: 'Esa imagen está en otro sitio. Permite leer imágenes de todos los sitios arriba y vuelve a intentarlo.' },
  errFetch: { en: 'Couldn’t read the last image. The site may block downloads.', ko: '마지막 이미지를 읽지 못했어요. 사이트가 다운로드를 막았을 수 있어요.', ja: '最後の画像を読み込めませんでした。サイトがダウンロードを制限している可能性があります。', es: 'No se pudo leer la última imagen. Puede que el sitio bloquee las descargas.' },
  errDecode: { en: 'The last image type can’t be converted yet (for example SVG).', ko: '마지막 이미지는 아직 변환할 수 없는 형식이에요(예: SVG).', ja: '最後の画像はまだ変換できない形式です(例: SVG)。', es: 'El tipo de la última imagen aún no se puede convertir (por ejemplo, SVG).' },
  errEncode: { en: 'Your browser can’t write this format.', ko: '이 브라우저는 이 형식으로 저장할 수 없어요.', ja: 'このブラウザはこの形式で保存できません。', es: 'Tu navegador no puede escribir este formato.' },
  footerPrivacy: { en: 'Nothing is uploaded', ko: '아무것도 업로드하지 않아요', ja: '何もアップロードしません', es: 'No se sube nada' },
  footerSource: { en: 'Source code', ko: '소스 코드', ja: 'ソースコード', es: 'Código fuente' },
};

const langs = ['en', 'ko', 'ja', 'es'];
for (const lang of langs) {
  const out = {};
  for (const [key, v] of Object.entries(M)) {
    const text = v[lang] ?? v.en;
    const n = (text.match(/\$\d/g) || []).length;
    let message = text.replace(/\$(\d)/g, (_, d) => `$P${d}$`);
    const entry = { message };
    if (n) {
      entry.placeholders = {};
      for (let i = 1; i <= n; i++) entry.placeholders[`p${i}`] = { content: `$${i}` };
    }
    out[key] = entry;
  }
  mkdirSync(join(root, '_locales', lang), { recursive: true });
  writeFileSync(join(root, '_locales', lang, 'messages.json'), JSON.stringify(out, null, 2) + '\n');
}
// sanity: name/summary limits
for (const lang of langs) {
  if (M.extName[lang].length > 75) throw new Error(`extName too long (${lang})`);
  if (M.extDescription[lang].length > 132) throw new Error(`extDescription too long (${lang}): ${M.extDescription[lang].length}`);
}
console.log('locales written:', langs.join(', '));
