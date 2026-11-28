# GS1 check digits and check characters

Open source implementations of every check digit and check character
calculation defined in section 7.9 of the
[GS1 General Specifications](https://ref.gs1.org/standards/genspecs/),
checked against Release 26.0 (ratified January 2026).

**[Try the live demo](https://mgh128.github.io/GS1_check_digits_and_check_characters/)**: the calculator running in your browser, with its
[user guide](https://mgh128.github.io/GS1_check_digits_and_check_characters/user_guide.html),
[developer guide](https://mgh128.github.io/GS1_check_digits_and_check_characters/developer-guide/) and
[WebAssembly demo page](https://mgh128.github.io/GS1_check_digits_and_check_characters/wasm/demo/).

| Subsection | Calculation | Function |
| --- | --- | --- |
| 7.9.1 | Standard check digit for fixed-length numeric GS1 data structures (GTIN, GLN, SSCC and others) | `checkDigit`, `verifyCheckDigit` |
| 7.9.2 | Weighting factors 2-, 3, 5+ and 5- for price/weight fields | `weightedProduct` |
| 7.9.3 | Check digit for the four-digit price/weight field | `priceWeightCheckDigit4` |
| 7.9.4 | Check digit for the five-digit price/weight field | `priceWeightCheckDigit5` |
| 7.9.5 | Check character pair for alphanumeric keys (GMN, HIDRI) | `checkCharacterPair`, `verifyCheckCharacterPair` |

## Status

| Part | State |
| --- | --- |
| Shared test vectors (`vectors/`) | Done |
| Plain JavaScript ES module (`js/`) | Done |
| Presets for individual GS1 keys (`js/gs1-keys.js`) | Done |
| WebAssembly module (Rust) with demo page (`wasm/`) | Done |
| Vue 3 web app with interactive explanations (`app/`) | Done |
| Developer guide (`app/public/developer-guide/`, sources in `guide/`) | Done |
| User guide (`app/public/user_guide.html`, sources in `guide/user/`) | Done |

## JavaScript module

`js/gs1-check.js` is a single ES module with no dependencies. It runs
unchanged in browsers, Node, Deno and Bun.

```js
import {
  checkDigit,
  verifyCheckDigit,
  priceWeightCheckDigit4,
  priceWeightCheckDigit5,
  checkCharacterPair,
  verifyCheckCharacterPair,
  explainCheckDigit,
} from './js/gs1-check.js';

checkDigit('37610425002123456');          // '9'   (7.9.1, Table 7-9)
verifyCheckDigit('376104250021234569');   // true
checkDigit('629104150021', { format: 'GTIN-13' }); // '3', length checked

priceWeightCheckDigit4('2875');           // '9'   (7.9.3, Table 7-15)
priceWeightCheckDigit5('14685');          // '6'   (7.9.4, Table 7-17)

checkCharacterPair('1987654Ad4X4bL5ttr2310c');          // '2K' (7.9.5, Figure 7-15)
verifyCheckCharacterPair('1987654Ad4X4bL5ttr2310c2K');  // true
```

### Rules

- Every input and output is a string. Leading zeros are significant, and an
  18-digit key does not fit safely in a JavaScript number.
- Input is never normalised. Spaces, brackets and AI prefixes are rejected,
  not stripped.
- `checkDigit` accepts any length, because 7.9.1 states that the algorithm is
  identical for all fixed-length numeric GS1 data structures. Pass
  `{ format }` to restrict the length to a row of Table 7-8: `'GTIN-8'`,
  `'GTIN-12'`, `'GTIN-13'`, `'GTIN-14'`, `'17 digits'` or `'18 digits'`.
- `checkCharacterPair` accepts 1 to 23 characters from the GS1 AI encodable
  character set, the limit that follows from the 25-character maximum for
  GMN and HIDRI.

### Errors

Invalid input throws a `Gs1CheckError` with a stable `code` and, where it
applies, the zero-based `position` of the first offending character.

| Code | Meaning |
| --- | --- |
| `NOT_A_STRING` | The argument is not a string |
| `EMPTY` | The string is empty |
| `NOT_NUMERIC` | A numeric input contains something other than the digits 0 to 9 |
| `BAD_LENGTH` | The input has the wrong length for the calculation or format |
| `INVALID_CHARACTER` | A character is outside the GS1 AI encodable character set |
| `UNKNOWN_FORMAT` | The `format` or weighting factor name is not recognised |

### Step-by-step traces

Each calculation has an `explain...` twin that returns every intermediate
value, laid out like the worked examples in section 7.9. The web app will
draw its interactive explanations from these.

```js
explainCheckDigit('37610425002123456');
// {
//   section: '7.9.1',
//   input: '37610425002123456',
//   steps: [ { position: 1, digit: 3, multiplier: 3, product: 9 }, ... ],
//   sum: 101,
//   nearestMultipleOfTen: 110,
//   checkDigit: '9',
//   result: '376104250021234569'
// }
```

Also available: `explainPriceWeightCheckDigit4`, `explainPriceWeightCheckDigit5`
and `explainCheckCharacterPair`. The published lookup tables are exported as
frozen constants: `WEIGHTED_PRODUCTS`, `PRICE_WEIGHT_FACTORS_4`,
`PRICE_WEIGHT_FACTORS_5`, `AI_ENCODABLE_CHARACTERS`, `CHECK_CHARACTERS` and
`PRIME_WEIGHTS`.

## Key presets

`js/gs1-keys.js` knows where the check digit or check character pair sits in
each GS1 identification key that has one, following the element string
definitions in section 3 of the General Specifications.

| Preset | Check | Structure | Section |
| --- | --- | --- | --- |
| `GTIN-8`, `GTIN-12`, `GTIN-13`, `GTIN-14` | Check digit | 8, 12, 13 or 14 digits | 3.3.2 |
| `SSCC` | Check digit | 18 digits | 3.3.1 |
| `GLN` | Check digit | 13 digits | 3.7.9 |
| `GSIN` | Check digit | 17 digits | 3.7.3 |
| `GSRN` | Check digit | 18 digits | 3.9.15 |
| `GRAI` | Check digit at position 13 | 13 digits, then an optional serial component of up to 16 characters | 3.9.3 |
| `GDTI` | Check digit at position 13 | 13 digits, then an optional serial component of up to 17 characters | 3.5.11 |
| `GCN` | Check digit at position 13 | 13 digits, then an optional serial component of up to 12 digits | 3.5.13 |
| `GMN` | Check character pair | Up to 25 characters including the pair | 3.9.13 |
| `HIDRI` | Check character pair | Up to 25 characters including the pair | 3.9.14 |

```js
import { verifyKey, completeKey, keyCheck, splitKey } from './js/gs1-keys.js';

verifyKey('SSCC', '376104250021234569');            // true
verifyKey('GRAI', '4012345000016AB-12/x');          // true, serial ignored by the check
keyCheck('GLN', '401234500001');                    // '6'
completeKey('GDTI', '401234500001', 'DOC-1');       // '4012345000016DOC-1'
completeKey('GMN', '1987654Ad4X4bL5ttr2310c');      // '1987654Ad4X4bL5ttr2310c2K'
splitKey('GRAI', '4012345000016AB-12/x');
// { key: 'GRAI', check: 'digit', data: '401234500001', checkValue: '6',
//   checkPosition: 12, serial: 'AB-12/x' }
```

Values are the keys themselves, without an Application Identifier. A GRAI is
given without the leading zero that AI (8003) places in front of it. A value
with the wrong structure throws a `Gs1CheckError`; a value with the right
structure and a wrong check returns `false`.

GIAI, GINC and CPID have no check digit or check character, so they have no
preset. The presets do not check GS1 Company Prefix validity or rules that
depend on it, such as the non-numeric character that a HIDRI grouping
reference must contain.

## WebAssembly module

`wasm/gs1-check.wasm` is the same set of calculations written in Rust and
compiled to WebAssembly. It is under 6 KB, needs no imports and uses no
bindings generator.

The simplest way to use it is the wrapper `wasm/gs1-check-wasm.js`, which has
the same function names and the same errors as `js/gs1-check.js`:

```js
import * as gs1 from './wasm/gs1-check-wasm.js';

await gs1.init();                                   // once
gs1.checkDigit('37610425002123456');                // '9'
gs1.checkCharacterPair('1987654Ad4X4bL5ttr2310c');  // '2K'
```

`init()` fetches `gs1-check.wasm` from next to the wrapper. Pass a URL, a
`Response` or the bytes to load it from somewhere else, for example
`await gs1.init(fs.readFileSync('wasm/gs1-check.wasm'))` in Node.

The wrapper offers the calculate and verify functions. The `explain...`
traces exist only in the JavaScript module. Input is limited to the module's
4096-byte buffer.

### Calling the module directly

| Export | Section | Returns |
| --- | --- | --- |
| `memory` | | The module's linear memory |
| `input_ptr()` | | Address of the input buffer |
| `input_capacity()` | | Size of the input buffer in bytes (4096) |
| `check_digit(len)` | 7.9.1 | The check digit, 0 to 9 |
| `weighted_product(factor, digit)` | 7.9.2 | The weighted product; `factor` is 0 for 2-, 1 for 3, 2 for 5+, 3 for 5-; -1 for invalid arguments |
| `price_weight_check_digit_4(len)` | 7.9.3 | The check digit, 0 to 9 |
| `price_weight_check_digit_5(len)` | 7.9.4 | The check digit, 0 to 9 |
| `check_value(len)` | 7.9.5 | The check value Ck, 0 to 1020 |
| `check_character_pair(len)` | 7.9.5 | The two check characters, packed as `first * 256 + second` |

Write the input as ASCII bytes at `input_ptr()`, call a function with the
number of bytes written, and read the result. A negative result is an error
encoded as `-(code + 8 * position)`, where code is 1 empty, 2 not numeric,
3 bad length, 4 invalid character.

`wasm/demo/index.html` walks through these steps with live examples and runs
the test vectors through both implementations. It has to be served over
HTTP: run `npm run serve` in the repository root and open
<http://localhost:8080/wasm/demo/>.

### Building

Requires Rust (the version pinned in `rust-toolchain.toml`, which also
installs the `wasm32-unknown-unknown` target).

```sh
npm run test:rust    # Rust unit tests
npm run build:wasm   # rebuild wasm/gs1-check.wasm
```

The crate in `wasm/` also works as an ordinary Rust library with no
dependencies.

## Web app

`app/` is a Vue 3 single-page app, written with the Options API, that puts
all of the above behind one form.

- Choose one of the four section 7.9 calculations or a GS1 key, then
  calculate a check digit or pair, or verify a complete value.
- Switch between the JavaScript module and the WebAssembly module, or run
  both and compare. The WebAssembly module is fetched only when first chosen.
- Open "Explain this calculation" for a live, step-by-step version of the
  worked examples in section 7.9: the multiplier grid of Table 7-9, the
  weighting factor lookups of Tables 7-10 to 7-17, and the value, prime
  weight and product grid of Figure 7-15, all redrawn as you type.
- Everything runs in the browser. There are no network requests after the
  page has loaded, no cookies and no analytics.

```sh
npm run app:install   # once
npm run app:dev       # development server
npm run app:test      # component and logic tests
npm run app:build     # static files in app/dist
```

The build in `app/dist` uses relative URLs only, so it can be served from any
path. `gs1-check.wasm` should be served as `application/wasm`; the app still
works if it is not.

### Styling and accessibility

The calculator and the WebAssembly demo page use the layout of the tools on
ref.gs1.org: the corporate header with the GS1 logo, the orange title banner,
white cards on a pale blue page and a centred footer.

- Both pages link `https://ref.gs1.org/styles/base.css` and take the GS1
  palette, typeface and type scale from it. The logo is also served by
  ref.gs1.org.
- `styles/gs1-base-fallback.css` is a local copy of that stylesheet inside a
  CSS cascade layer. Rules in a layer lose to rules outside one, so the copy
  only takes effect when the hosted file cannot be loaded, for example
  offline. No script is involved. Its header says how to refresh it.
- `styles/gs1-tool.css` holds the page shell and form controls that the two
  pages share, and `app/src/styles.css` and `wasm/demo/demo.css` hold what is
  particular to each. All three are written mobile first.

The pages are built to WCAG 2.2 level AA: a skip link, one `h1` and ordered
headings, landmarks, labelled controls, errors announced and tied to their
field, a visible focus outline, text contrast of at least 4.5:1, touch targets
of at least 44 pixels, reflow down to 320 pixels wide, and support for reduced
motion and forced colours. The notes at the top of `styles/gs1-tool.css` list
the rules to keep when changing colours or sizes. One deliberate difference
from ref.gs1.org: the title banner uses the palette's accessible orange
(`--gs1-color-orange-accessible`), on which white text reaches 4.6:1; on the
brand orange it would reach 3.2:1.

All interface text lives in `app/src/messages.js`.

## Developer guide

`app/public/developer-guide/index.html` is a self-contained developer handover
guide: purpose and standards, file inventory, integration recipes, data
contracts, a live playground that runs both implementations with a
step-by-step trace, an in-browser test vector runner, an index of every
function with its source, the calculator's reactive state, and maintenance
procedures. It is one HTML file with a vendored copy of Vue and copies of the
engine files beside it, makes no requests to other hosts, and works offline
after the first visit.

The calculator links to it, and `npm run app:build` places it in
`app/dist/developer-guide/`. To read it without building anything, run
`npm run serve` and open
<http://localhost:8080/app/public/developer-guide/>.

The guide is generated. Its sources are in `guide/src/`, and its recipes are
runnable files in `guide/recipes/`. After changing those, or any engine file,
run:

```sh
npm run guide:build
```

`npm test` fails if the committed guide is out of date, and audits it for
template errors, colour contrast, third-party hosts and personal identifiers.

## User guide

`app/public/user_guide.html` is the guide for people who use the calculator
rather than build on it: a quick start, a six-step first calculation, one
section for each thing the calculator does, tips, a small live demo, common
questions and a quick reference. Its screenshots carry numbered markers that
are explained underneath, and open enlarged when selected. It is a single
file that reuses the developer guide's copy of Vue and of the engine, makes
no requests to other hosts, and can be read offline after the first visit.

The calculator and the developer guide both link to it, and
`npm run app:build` places it in `app/dist/user_guide.html`.

It is generated by the same command as the developer guide,
`npm run guide:build`, from the sources in `guide/user/`. The screenshots and
the positions of their markers come from `guide/capture-user.mjs`, which
measures the calculator's own elements; run it again if the calculator's
appearance or wording changes. `npm test` audits the user guide as well.

## Live demo on GitHub Pages

The workflow in `.github/workflows/pages.yml` publishes the site at
<https://mgh128.github.io/GS1_check_digits_and_check_characters/> on every push to `main`. It builds the calculator, checks that the
committed guides are up to date, and assembles the site with
`npm run pages:build` (`scripts/build-pages.mjs`), which writes `_site/`:

| Path | Page |
| --- | --- |
| `/` | The calculator |
| `/user_guide.html` | User guide |
| `/developer-guide/` | Developer guide |
| `/wasm/demo/` | WebAssembly demo page |

The repository's Pages source has to be set to **GitHub Actions** once, under
Settings > Pages. Every URL in the build is relative, so the same files work
under any path on any static host.

## Hosting on your own Apache server

`npm run apache:build` assembles the same site in `_site/` and adds an
`.htaccess` file that serves the WebAssembly module as `application/wasm`,
compresses text and WebAssembly, sets caching, and adds security headers
including a Content Security Policy. Upload the folder to any path on an
Apache 2.x server. `npm run apache:package` wraps it in
`gs1-check-digits-apache.tar.gz`, and the Pages workflow attaches the same
package to each run as the artifact **apache-site**.

Step-by-step instructions, the server requirements and the checks to run after
uploading are in [deploy/apache/README.md](deploy/apache/README.md).

## Test vectors

`vectors/test-vectors.json` is the single source of truth that every
implementation in this repository is tested against. Entries marked
`"origin": "spec"` are the worked examples printed in section 7.9, including
their intermediate values. Entries marked `"origin": "derived"` are not in the
specification; they were computed from the published tables to cover edge
cases.

## Running the tests

Requires Node 20 or later. There is nothing to install.

```sh
npm test
```

This runs the JavaScript tests and the WebAssembly tests, which compare the
two implementations on every four-digit and five-digit price/weight field and
on tens of thousands of random valid and invalid inputs, followed by the
developer guide's recipes and the audits of both guides.

## Notes on the specification text

`docs/errata-section-7.9.md` lists a few places where the wording of section
7.9 is loose or a cross-reference points to the wrong table. None affects a
result.

## Licence

Apache License 2.0. See `LICENSE`.
