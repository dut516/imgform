// Pro configuration. Values marked REPLACE are filled in after the Polar product is created.
export const POLAR_API = 'https://api.polar.sh/v1/customer-portal/license-keys';
export const POLAR_ORG_ID = '3031b68f-a5f1-45ee-a9b0-b52cd7c13f12';
// Only keys from this benefit unlock Imgform (the org also sells Pagefold and Tabsafe).
export const POLAR_BENEFIT_ID = 'REPLACE_BENEFIT_ID';
export const BUY_URL = 'REPLACE_BUY_URL';
export const PRICE_LABEL = '$9';

export const LICENSE_GRACE_DAYS = 30; // Pro keeps working offline this long after the last good check
export const LICENSE_RECHECK_DAYS = 7;

export const SOURCE_URL = 'https://github.com/dut516/imgform';
export const BATCH_LIMIT = 200; // max images per "save all"
