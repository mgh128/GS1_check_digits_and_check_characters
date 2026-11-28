/**
 * Captures the user guide's screenshots and works out where their annotations go.
 *
 *   npm run app:build
 *   npx vite preview --port 4173   (in app/, in another terminal)
 *   NODE_PATH=$(npm root -g) node guide/capture-user.mjs http://localhost:4173/
 *
 * Writes guide/user/screenshots/*.png and guide/user/screenshots/annotations.json.
 * Each annotation names an element of the calculator; its position is measured
 * from the page and stored as percentages of the screenshot, so the guide can
 * draw the numbered markers as overlays at any size. A marker is anchored to
 * the top right-hand corner of its element, and the guide's stylesheet nudges
 * it up and outwards from there, so it does not cover the element's text.
 *
 * Needs Playwright, which is not a dependency of this repository. The
 * committed PNGs were then reduced to 128-colour palette PNGs.
 *
 * @license Apache-2.0
 */
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.argv[2] ?? 'http://localhost:4173/';
const dir = join(dirname(fileURLToPath(import.meta.url)), 'user/screenshots');
mkdirSync(dir, { recursive: true });

const FORM = 'form.panel';
const RESULT = 'section.result';
const LAYOUT = '.layout';
const EXPLAIN = 'details.explain';
const BACKEND = 'fieldset.choice >> nth=1';
const MODE = 'fieldset.choice >> nth=0';

/** `go` prepares the page; `clip` is a selector or 'viewport'; `marks` are [selector, description]. */
const shots = [
  {
    name: '01_landing_page', clip: 'viewport',
    alt: 'The check digit calculator as it first opens: an empty form on the left, an empty Result panel on the right and a closed Explain this calculation section below',
    caption: 'The calculator when it first opens.',
    go: async () => {},
    marks: [
      [FORM, 'The form. Here you choose what to check, the mode, and type your value.'],
      [RESULT, 'The Result panel. The check digit and the complete value appear here as you type.'],
      [EXPLAIN, 'Explain this calculation. Open it to see the working, step by step.'],
      ['.doc-links', 'Links to this user guide and to the developer guide.'],
    ],
  },
  {
    name: '02_choose_key', clip: FORM,
    alt: 'The form with GTIN-13 chosen in the What do you want to check list, and a hint underneath saying a GTIN-13 has 13 digits including the check digit',
    caption: 'GTIN-13 chosen from the list.',
    go: async (p) => { await p.selectOption('#preset', 'GTIN-13'); },
    marks: [
      ['#preset', 'The list now shows GTIN-13.'],
      ['#preset-hint', 'The hint describes the key: 13 digits, including the check digit.'],
    ],
  },
  {
    name: '03_enter_digits', clip: FORM,
    alt: 'The form in Calculate mode with the twelve digits 629104150021 typed into the box labelled Digits without the check digit',
    caption: 'Twelve digits typed, without a check digit.',
    go: async (p) => { await p.selectOption('#preset', 'GTIN-13'); await p.fill('#value', '629104150021'); },
    marks: [
      [MODE, 'Mode is set to Calculate.'],
      ['#value', 'The twelve digits, typed without spaces.'],
    ],
  },
  {
    name: '04_basic_result', clip: RESULT,
    alt: 'The Result panel showing check digit 3 and the complete value 6291041500213 with the final 3 highlighted',
    caption: 'The check digit, and the complete GTIN-13.',
    go: async (p) => { await p.selectOption('#preset', 'GTIN-13'); await p.fill('#value', '629104150021'); },
    marks: [
      ['dl.summary dd >> nth=0', 'The check digit: 3.'],
      ['.complete', 'The complete value. The check digit is highlighted at the end.'],
    ],
  },
  {
    name: '05_copy', clip: RESULT,
    alt: 'The Result panel after pressing Copy: the button next to the complete value 6291041500213 now reads Copied',
    caption: 'The button confirms the copy.',
    go: async (p) => { await p.selectOption('#preset', 'GTIN-13'); await p.fill('#value', '629104150021'); await p.click('section.result button'); },
    marks: [['section.result button', 'The button reads Copied. The complete value is on your clipboard.']],
  },
  {
    name: '06_verify_valid', clip: LAYOUT,
    alt: 'Verify mode with the complete GTIN-13 6291041500213 entered; the Result panel shows a green Valid message saying the check digit 3 is correct',
    caption: 'A complete value with a correct check digit.',
    go: async (p) => { await p.selectOption('#preset', 'GTIN-13'); await p.check('input[value="verify"]'); await p.fill('#value', '6291041500213'); },
    marks: [
      [MODE, 'Mode is set to Verify.'],
      ['#value', 'The complete number, including its last digit.'],
      ['.verdict', 'Valid: the last digit is the correct check digit.'],
    ],
  },
  {
    name: '07_verify_not_valid', clip: LAYOUT,
    alt: 'Verify mode with 6291041500218 entered; the Result panel shows a red Not valid message saying the check digit is 8 but the calculation gives 3, and shows the value with the correct check',
    caption: 'A complete value with a wrong check digit.',
    go: async (p) => { await p.selectOption('#preset', 'GTIN-13'); await p.check('input[value="verify"]'); await p.fill('#value', '6291041500218'); },
    marks: [
      ['.verdict', 'Not valid. The message gives the digit you entered and the digit it should be.'],
      ['.complete', 'Value with the correct check: your value with the last digit put right.'],
    ],
  },
  {
    name: '08_explain', clip: EXPLAIN,
    alt: 'The Explain this calculation section open for 629104150021: a grid of positions, digits, multipliers 1 and 3 and products, then the sum 57 and the subtraction 60 minus 57 equals 3',
    caption: 'The working for a GTIN-13, in three steps.',
    go: async (p) => { await p.selectOption('#preset', 'GTIN-13'); await p.fill('#value', '629104150021'); await p.click('summary'); },
    marks: [
      ['summary', 'Select this heading to open or close the explanation.'],
      ['table.grid', 'Step 1: each digit, its multiplier and their product.'],
      ['.conclusion', 'The conclusion: the check digit.'],
    ],
  },
  {
    name: '09_serial', clip: LAYOUT,
    alt: 'GRAI chosen in Calculate mode with 401234500001 as the digits and AB-12/x in the serial component box; the complete value is 4012345000016AB-12/x with the 6 highlighted in the middle',
    caption: 'A GRAI with a serial component.',
    go: async (p) => { await p.selectOption('#preset', 'GRAI'); await p.fill('#value', '401234500001'); await p.fill('#serial', 'AB-12/x'); },
    marks: [
      ['#value', 'The twelve digits before the check digit.'],
      ['#serial', 'The serial component. It is optional.'],
      ['.complete', 'The check digit sits at position 13, before the serial component.'],
    ],
  },
  {
    name: '10_price_weight', clip: LAYOUT,
    alt: 'Five-digit price/weight field chosen with 14685 entered; the Result panel shows check digit 6 and a note that section 2.1 calls it the price verifier digit or measure verifier digit',
    caption: 'The check digit of a five-digit price field.',
    go: async (p) => { await p.selectOption('#preset', 'price5'); await p.click('text=Load the example'); },
    marks: [
      ['#preset', 'Five-digit price/weight field (7.9.4).'],
      ['dl.summary dd >> nth=0', 'The check digit for the field 14685.'],
    ],
  },
  {
    name: '11_check_character_pair', clip: LAYOUT,
    alt: 'GMN chosen in Verify mode with 1987654Ad4X4bL5ttr2310c2K entered; the Result panel shows Valid and the check character pair 2K',
    caption: 'A Global Model Number with its two check characters.',
    go: async (p) => { await p.selectOption('#preset', 'GMN'); await p.check('input[value="verify"]'); await p.fill('#value', '1987654Ad4X4bL5ttr2310c2K'); },
    marks: [
      ['#value', 'The complete GMN. Capital and small letters must be kept as they are.'],
      ['.verdict', 'Valid: the last two characters, 2K, are the correct pair.'],
    ],
  },
  {
    name: '12_both_backends', clip: LAYOUT,
    alt: 'Both, and compare selected under Calculate with; the Result panel says Calculated with JavaScript + WebAssembly and JavaScript and WebAssembly give the same result',
    caption: 'Both implementations run and compared.',
    go: async (p) => { await p.selectOption('#preset', 'pair'); await p.click('text=Load the example'); await p.check('input[value="both"]'); await p.waitForSelector('.notice'); },
    marks: [
      [BACKEND, 'Calculate with: Both, and compare.'],
      ['.notice', 'The two implementations agree.'],
    ],
  },
  {
    name: '13_error_state', clip: FORM,
    alt: 'A GTIN-13 typed with spaces as 6291041 50021 3; the box has a red border, a message says only the digits 0 to 9 are allowed and character 8 is not a digit, and a button offers to remove spaces, brackets and hyphens',
    caption: 'A value pasted with spaces.',
    go: async (p) => { await p.selectOption('#preset', 'GTIN-13'); await p.check('input[value="verify"]'); await p.fill('#value', '6291041 50021 3'); },
    marks: [
      ['#value-error', 'The message says which character is the problem.'],
      ['.actions button >> nth=0', 'Remove spaces, brackets and hyphens: cleans the value for you.'],
    ],
  },
  {
    name: '14_after_tidy', clip: LAYOUT,
    alt: 'After pressing the remove spaces button the value reads 6291041500213 and the Result panel shows Valid',
    caption: 'The same value after one press of the button.',
    go: async (p) => { await p.selectOption('#preset', 'GTIN-13'); await p.check('input[value="verify"]'); await p.fill('#value', '6291041 50021 3'); await p.click('.actions button >> nth=0'); },
    marks: [
      ['#value', 'The spaces have gone.'],
      ['.verdict', 'The value can now be checked, and it is valid.'],
    ],
  },
  {
    name: '15_load_example', clip: FORM,
    alt: 'The standard check digit calculation chosen, with the example 37610425002123456 from the specification loaded into the value box',
    caption: 'The worked example from the specification, loaded with one press.',
    go: async (p) => { await p.click('text=Load the example'); },
    marks: [['.actions button >> nth=0', 'Load the example from the specification.'], ['#value', 'The example from Table 7-9.']],
  },
];

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, permissions: ['clipboard-read', 'clipboard-write'] });
const page = await context.newPage();

const pad = 14;
const out = {};
for (const shot of shots) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForSelector('#preset');
  await shot.go(page);
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.waitForTimeout(250);
  // Everything is measured in page coordinates, so it does not matter how far the page has scrolled.
  const scroll = await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY, height: document.documentElement.scrollHeight }));
  const pageBox = async (selector) => {
    const b = await page.locator(selector).boundingBox();
    if (!b) throw new Error(`${shot.name}: nothing matches ${selector}`);
    return { x: b.x + scroll.x, y: b.y + scroll.y, width: b.width, height: b.height };
  };
  let clip;
  if (shot.clip === 'viewport') {
    // The whole page, so that nothing the annotations point at is cut off.
    clip = { x: 0, y: 0, width: 1440, height: scroll.height };
  } else {
    const b = await pageBox(shot.clip);
    const x = Math.max(0, b.x - pad);
    const y = Math.max(0, b.y - pad);
    clip = { x, y, width: Math.min(1440 - x, b.width + 2 * pad), height: b.height + 2 * pad };
  }
  const round = (n) => Math.round(n * 100) / 100;
  const annotations = [];
  for (const [selector, desc] of shot.marks) {
    const b = await pageBox(selector);
    annotations.push({
      label: annotations.length + 1,
      desc,
      // Marker centre: the element's top right-hand corner.
      xPct: round(((b.x + b.width - clip.x) / clip.width) * 100),
      yPct: round(((b.y - clip.y) / clip.height) * 100),
      // Highlight box: the element itself.
      box: { xPct: round(((b.x - clip.x) / clip.width) * 100), yPct: round(((b.y - clip.y) / clip.height) * 100), wPct: round((b.width / clip.width) * 100), hPct: round((b.height / clip.height) * 100) },
    });
  }
  await page.screenshot({ path: join(dir, `${shot.name}.png`), clip, fullPage: true });
  out[shot.name] = { alt: shot.alt, caption: shot.caption, width: Math.round(clip.width), height: Math.round(clip.height), annotations };
}
writeFileSync(join(dir, 'annotations.json'), `${JSON.stringify(out, null, 2)}\n`);
await browser.close();
console.log(`${shots.length} screenshots and annotations.json written to guide/user/screenshots/`);
