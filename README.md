# Imgform

Right-click any image and save it as PNG, JPG or WebP. Converted on your device: nothing is uploaded, no account, no tracking.

## Features
- Free, unlimited, no account: PNG / JPG / WebP from the right-click menu. Reads WebP, AVIF, GIF (first frame), PNG, JPG. Save into a subfolder of Downloads (`Images/{site}`, `{date}`).
- Photo metadata (EXIF, GPS) is not copied into saved files: the image is re-encoded from pixels (checked in the browser test).
- Pro (one-time, license key via Polar): JPG/WebP quality, resize (% or max width), file-name patterns (`{name} {site} {date} {time} {n}`), save every image on a page.

## Install
- Microsoft Edge: [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/ccmddkkeimhoknjcnpdpcbhifekdlhii)
- Chrome and Firefox: in store review.

## Privacy
Images are fetched from the address the page already uses and converted with `OffscreenCanvas` inside the extension. The only outside call is the license check to Polar, and only after a Pro key is entered. See `site/privacy.html`.

## Develop
```
npm install
npm test               # unit tests
npm run test:browser   # Edge end-to-end: real conversion, permission flow, Pro gating, popup
npm run locales        # _locales from tools/locales.mjs (single source for all UI text)
npm run icons          # icons/ and store/logo-300.png
node tools/make-store-assets.mjs   # store screenshots and promo tiles
npm run package        # dist/imgform-<version>.zip
```
Load unpacked: `chrome://extensions` → Developer mode → Load unpacked → this folder.

## Pro setup
Fill `POLAR_BENEFIT_ID` and `BUY_URL` in `src/config.js` after creating the Polar product (license-key benefit, activation limit 3). Until then the buy button is hidden.

## Also from the same author
- **[Pagefold](https://chromewebstore.google.com/detail/chlioedjaodahgobjhnnbmamlfcfcjmn)** — save web pages to Google Drive as PDF or Google Docs.
- **[Tabsafe](https://microsoftedge.microsoft.com/addons/detail/haadmfmahhjdmkmfjgiipakncfpmaono)** — save tabs and sessions that never get lost.
- For VS Code: **[Docquill](https://marketplace.visualstudio.com/items?itemName=sukyo.docquill)** (Python docstrings), **[Doxquill](https://marketplace.visualstudio.com/items?itemName=sukyo.doxquill)** (C/C++ Doxygen comments), **[Tagtrail](https://marketplace.visualstudio.com/items?itemName=sukyo.tagtrail)** (TODO tree).

## License
MIT
