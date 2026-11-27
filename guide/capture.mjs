/**
 * Captures the calculator screenshots embedded in the developer guide.
 *
 *   npm run app:build
 *   npx vite preview --port 4173   (in app/, in another terminal)
 *   NODE_PATH=$(npm root -g) node guide/capture.mjs http://localhost:4173/
 *
 * Needs Playwright, which is not a dependency of this repository. The
 * screenshots only need recapturing when the calculator's appearance changes.
 * The committed files were then reduced to 128-colour palette PNGs to keep
 * the guide small; any PNG optimiser will do.
 *
 * @license Apache-2.0
 */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.argv[2] ?? 'http://localhost:4173/';
const dir = join(dirname(fileURLToPath(import.meta.url)), 'screenshots');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 1 });
// Away from ref.gs1.org the site stylesheet is absent; block it so the capture does not wait for it.
await page.route('**/styles/base.css', (route) => route.abort());
const shot = async (name) => {
  await page.waitForTimeout(200); // let the explanation finish laying out
  await page.screenshot({ path: join(dir, `${name}.png`), fullPage: true });
};
const open = async () => { await page.goto(url); await page.waitForSelector('#preset'); };

await open();
await shot('01-initial');

await page.click('text=Load the example');
await page.click('summary');
await shot('02-standard-explained');

await open();
await page.selectOption('#preset', 'SSCC');
await page.check('input[value="verify"]');
await page.fill('#value', '376104250021234560');
await shot('03-verify-not-valid');

await open();
await page.fill('#value', '62910 4150021');
await shot('04-validation-error');

await open();
await page.selectOption('#preset', 'GRAI');
await page.fill('#value', '401234500001');
await page.fill('#serial', 'AB-12/x');
await shot('05-key-with-serial');

await open();
await page.selectOption('#preset', 'pair');
await page.click('text=Load the example');
await page.check('input[value="both"]');
await page.waitForSelector('.notice');
await page.click('summary');
await shot('06-pair-both-backends');

await open();
await page.selectOption('#preset', 'price5');
await page.click('text=Load the example');
await page.click('summary');
await shot('07-price-weight-explained');

await browser.close();
console.log('Screenshots written to guide/screenshots/');
