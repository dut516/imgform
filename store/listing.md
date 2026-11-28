# Imgform 스토어 등록 자료 (Chrome Web Store · Edge Add-ons)

## 기본
- 이름(manifest, 언어별 자동): `Imgform – Save Image as PNG, JPG or WebP`
- 요약(132자 이내, 언어별 자동): `Right-click any image to save it as PNG, JPG or WebP. Free, unlimited, no account. Converted on your device, never uploaded.`
- 카테고리: Productivity → Tools (Chrome: "Tools")
- 언어: English(기본), 한국어, 日本語, Español
- 홈페이지: https://dut516.github.io/imgform/
- 개인정보처리방침: https://dut516.github.io/imgform/privacy.html
- 지원: https://github.com/dut516/imgform/issues
- 그래픽: `store/logo-300.png`(128 아이콘은 zip 안), `store/screenshots/en-1..3.png`, `store/promo-440x280.png` (한국어 등록에는 ko 파일)

## 상세 설명 (English)
Save any image on the web as PNG, JPG or WebP, straight from the right-click menu.
Free, unlimited, no account.

HOW IT WORKS
1. Right-click an image.
2. Choose "Save image as PNG / JPG / WebP" and pick a format.
3. The converted file lands in your Downloads folder.

PRIVATE BY DESIGN
• Images are read and converted inside your browser. Nothing is uploaded.
• Photo metadata (EXIF: camera details, GPS location) is not copied into the saved file.
• No account, no analytics, no ads, no tracking.
• Open source (MIT). Read the code: https://github.com/dut516/imgform
• Asks for one optional permission ("read images from all sites") only when an image is on another domain, and only if you allow it.

FREE
• PNG, JPG and WebP from the right-click menu. Unlimited, no account, no sign-up.
• Reads WebP, AVIF, GIF (first frame), PNG and JPG.
• Save into a folder of your choice inside Downloads, e.g. Images/{site} or Images/{date}.
• Option to choose the save location every time.

PRO (one-time payment)
• Quality slider for JPG and WebP
• Resize: scale by % or set a max width
• File-name patterns: {name} {site} {date} {time} {n}
• Save every image on the page at once, skipping small icons

Not affiliated with any other image-saving extension.

## 상세 설명 (한국어)
웹의 어떤 이미지든 우클릭 메뉴에서 바로 PNG, JPG, WebP로 저장하세요.
무료·무제한·가입 없음.

사용법
1. 이미지를 우클릭합니다.
2. "PNG·JPG·WebP로 이미지 저장"에서 형식을 고릅니다.
3. 변환된 파일이 다운로드 폴더에 저장됩니다.

처음부터 개인정보 보호
• 이미지는 브라우저 안에서만 읽고 변환합니다. 아무것도 업로드하지 않습니다.
• 사진 정보(EXIF: 카메라 정보, GPS 위치)는 저장 파일에 옮기지 않습니다.
• 회원가입, 분석, 광고, 추적이 없습니다.
• 소스 코드 공개(MIT): https://github.com/dut516/imgform
• 다른 주소(CDN)에 있는 이미지일 때만, 허용할 경우에 한해 "모든 사이트의 이미지 읽기" 권한을 한 번 요청합니다.

무료
• 우클릭으로 PNG·JPG·WebP 저장. 무제한, 회원가입 없음
• WebP, AVIF, GIF(첫 프레임), PNG, JPG 읽기
• 다운로드 안의 원하는 폴더에 저장(예: 이미지/{site}, 이미지/{date})
• 저장 위치를 매번 고르는 옵션

Pro (한 번 결제)
• JPG·WebP 화질 조절
• 크기 조절: 비율(%) 또는 최대 너비
• 파일 이름 규칙: {name} {site} {date} {time} {n}
• 페이지의 이미지를 한 번에 전부 저장(작은 아이콘은 건너뛰기)

다른 이미지 저장 확장과 관련이 없습니다.

## 개인정보 관행 탭 (Chrome 대시보드)
- 단일 목적: "Save images from web pages in a chosen file format (PNG, JPG or WebP)."
- 권한 사유
  - contextMenus: Adds the right-click menu item used to pick the format.
  - downloads: Saves the converted image file to the user's Downloads folder.
  - storage: Stores the user's settings and Pro license status locally.
  - activeTab: Reads the image the user right-clicked, or lists images on the current tab when the user presses "save all".
  - scripting: Runs a one-time function in the current tab, after a user action, to read an image that cannot be fetched directly (e.g. blob: URLs) or to list images for "save all".
  - Optional host permission <all_urls>: Requested only after the user clicks "Allow", so images hosted on other domains (CDNs) can be read for conversion. No page content is collected.
- 원격 코드: 사용 안 함 (No, I am not using remote code)
- 수집 데이터: 체크 없음. (Pro 키 확인은 결제 제공자 Polar와의 통신이며 사용자 데이터를 수집·판매하지 않음)
- 세 가지 인증 모두 체크: 판매 안 함 / 무관한 목적 사용 안 함 / 신용 평가 사용 안 함

## Edge 추가 메모
- 0.1.1 변경: 요약·설명에 "Free, unlimited, no account", 하위 폴더 옵션, EXIF 미복사 안내(Edge 실제 테스트로 확인).
- 같은 zip, 같은 설명. "Search terms"(최대 7개): save image as png, webp to jpg, image converter, save as jpg, convert webp, image downloader, png converter
