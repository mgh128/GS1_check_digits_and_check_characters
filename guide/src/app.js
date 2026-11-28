/*
 * Developer guide application. Vue 3 global build, Options API only.
 * Assembled into app/public/developer-guide/index.html by guide/build.mjs.
 */
(function () {
  'use strict';

  var D = window.GUIDE_DATA;

  /* The engine modules are kept outside Vue's reactivity; `engineState` tells the app when they exist. */
  var G = null; // js/gs1-check.js
  var K = null; // js/gs1-keys.js
  var W = null; // wasm/gs1-check-wasm.js
  var RAW = null; // raw exports of a second WebAssembly instance, for the raw-call inspector

  var CALCULATE = { digit: 'checkDigit', price4: 'priceWeightCheckDigit4', price5: 'priceWeightCheckDigit5', pair: 'checkCharacterPair' };
  var EXPLAIN = { digit: 'explainCheckDigit', price4: 'explainPriceWeightCheckDigit4', price5: 'explainPriceWeightCheckDigit5', pair: 'explainCheckCharacterPair' };
  var RAW_EXPORT = { digit: 'check_digit', price4: 'price_weight_check_digit_4', price5: 'price_weight_check_digit_5', pair: 'check_character_pair' };
  var WASM_CODES = ['', 'EMPTY', 'NOT_NUMERIC', 'BAD_LENGTH', 'INVALID_CHARACTER'];

  var NAV = [
    { group: 'Start here', items: [
      { id: 'quick-reference', title: 'Quick reference', keywords: 'cheat sheet commands serve one-liners defaults limits' },
    ] },
    { group: '1. Purpose and standards', items: [
      { id: 'purpose', title: 'What the tool does', keywords: 'check digit check character pair calculate verify' },
      { id: 'standards', title: 'Standards enforced', keywords: 'general specifications release 26 section 7.9 tables figure' },
    ] },
    { group: '2. Stack, files and integration', items: [
      { id: 'bom', title: 'Bill of materials', keywords: 'vue vite vitest rust wasm dependencies versions' },
      { id: 'project-tree', title: 'Project tree', keywords: 'files directories sizes entry points' },
      { id: 'data-artifacts', title: 'Normative data artifacts', keywords: 'tables weighting factors character set prime weights' },
      { id: 'table-artifacts-inspector', title: 'Table inspector', keywords: 'browse search lookup tables keys vectors' },
      { id: 'integration-recipes', title: 'Integration recipes', keywords: 'browser worker node server wasm copy' },
      { id: 'headless-batch', title: 'Headless and batch use', keywords: 'footprint minimal files batch script throughput' },
      { id: 'web-embedding', title: 'Embedding in your own page', keywords: 'react angular svelte init async state machine' },
      { id: 'web-workers-batch', title: 'Web Worker batches', keywords: 'worker progress main thread' },
    ] },
    { group: '3. Inputs, outputs and contracts', items: [
      { id: 'inputs', title: 'Input controls', keywords: 'preset mode value serial backend form' },
      { id: 'outputs', title: 'Outputs and return shapes', keywords: 'evaluate result trace object' },
      { id: 'error-codes', title: 'Error codes', keywords: 'Gs1CheckError NOT_NUMERIC BAD_LENGTH INVALID_CHARACTER position' },
      { id: 'scheme-directory', title: 'Key directory', keywords: 'GTIN SSCC GLN GSIN GSRN GRAI GDTI GCN GMN HIDRI' },
      { id: 'test-vectors', title: 'Test vectors and runner', keywords: 'fixtures run pass fail spec derived' },
    ] },
    { group: '4. Lifecycle and data flow', items: [
      { id: 'lifecycle', title: 'Request lifecycle', keywords: 'bootstrap event evaluate backend render' },
      { id: 'regex-table', title: 'Patterns and character sets', keywords: 'regex tidy character class ascii' },
    ] },
    { group: '5. Algorithms', items: [
      { id: 'algorithms', title: 'The four calculations', keywords: 'modulo 10 weights 3 1 prime 1021 formula' },
      { id: 'live-playground', title: 'Live playground', keywords: 'try calculate verify trace javascript webassembly' },
      { id: 'weighting-explorer', title: 'Weighting factor explorer', keywords: '2- 3 5+ 5- weighted product rule' },
      { id: 'wasm-inspector', title: 'WebAssembly raw-call inspector', keywords: 'exports memory input_ptr negative result decode' },
    ] },
    { group: '6. Code reference', items: [
      { id: 'methods-index', title: 'Methods index', keywords: 'functions signatures parameters source lines' },
    ] },
    { group: '7. User interface', items: [
      { id: 'state-dictionary', title: 'Reactive state', keywords: 'data computed watch props' },
      { id: 'reactive-cascade', title: 'Reactive cascade', keywords: 'input event computed evaluation render' },
      { id: 'dom-mapping-table', title: 'DOM and directive map', keywords: 'selectors v-model click change emit' },
      { id: 'screens', title: 'Screens', keywords: 'screenshots states error verify explain' },
    ] },
    { group: '8. Maintenance', items: [
      { id: 'algorithm-matrix', title: 'Algorithm matrix', keywords: 'summary modulus alphabet length' },
      { id: 'error-detection-lab', title: 'Error detection lab', keywords: 'substitution transposition undetected' },
      { id: 'key-anatomy', title: 'Key definition anatomy', keywords: 'GS1_KEYS dataLength serial maxLength' },
      { id: 'troubleshooting-matrix', title: 'Troubleshooting', keywords: 'CORS file wasm mime stale service worker' },
      { id: 'how-to', title: 'How to change things', keywords: 'add key new release rebuild wasm translate tests' },
    ] },
  ];

  var PLAYGROUND_DEMOS = [
    { id: 'd1', label: 'SSCC from Table 7-9', preset: 'standard', mode: 'calculate', input: '37610425002123456', serial: '' },
    { id: 'd2', label: 'Sum already a multiple of ten', preset: 'GTIN-8', mode: 'calculate', input: '1234567', serial: '' },
    { id: 'd3', label: 'Four-digit price field (Table 7-15)', preset: 'price4', mode: 'calculate', input: '2875', serial: '' },
    { id: 'd4', label: 'Five-digit price field (Table 7-17)', preset: 'price5', mode: 'calculate', input: '14685', serial: '' },
    { id: 'd5', label: 'GMN from Figure 7-15', preset: 'GMN', mode: 'verify', input: '1987654Ad4X4bL5ttr2310c2K', serial: '' },
    { id: 'd6', label: 'GRAI with a serial component', preset: 'GRAI', mode: 'verify', input: '4012345000016AB-12/x', serial: '' },
    { id: 'd7', label: 'Wrong check digit', preset: 'SSCC', mode: 'verify', input: '376104250021234560', serial: '' },
    { id: 'd8', label: 'Space in the input', preset: 'GTIN-13', mode: 'verify', input: '62910 41500213', serial: '' },
    { id: 'd9', label: 'Longest check character input', preset: 'pair', mode: 'calculate', input: 'zzzzzzzzzzzzzzzzzzzzzzz', serial: '' },
  ];

  var KEY_FAMILY = {
    'GTIN-8': 'Trade items', 'GTIN-12': 'Trade items', 'GTIN-13': 'Trade items', 'GTIN-14': 'Trade items',
    SSCC: 'Logistics', GSIN: 'Logistics', GLN: 'Locations', GSRN: 'Services',
    GRAI: 'Assets', GDTI: 'Documents and coupons', GCN: 'Documents and coupons',
    GMN: 'Models and devices', HIDRI: 'Models and devices',
  };

  function escapeHtml(text) {
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fixturesFrom(vectors) {
    var list = [];
    function add(group, kind, section, items, expectedOf) {
      items.forEach(function (v, i) {
        list.push({
          id: group + '-' + i, group: group, kind: kind, key: v.key || '', section: section, origin: v.origin,
          reference: v.reference || '', input: v.input !== undefined ? v.input : v.data, expected: expectedOf(v),
          serial: v.serial || '', value: v.value || '',
        });
      });
    }
    add('standardCheckDigit', 'digit', '7.9.1', vectors.standardCheckDigit, function (v) { return v.checkDigit; });
    add('priceWeightCheckDigit4', 'price4', '7.9.3', vectors.priceWeightCheckDigit4, function (v) { return v.checkDigit; });
    add('priceWeightCheckDigit5', 'price5', '7.9.4', vectors.priceWeightCheckDigit5, function (v) { return v.checkDigit; });
    add('checkCharacterPair', 'pair', '7.9.5', vectors.checkCharacterPair, function (v) { return v.checkCharacters; });
    add('keys', 'key', '3', vectors.keys, function (v) { return v.check; });
    return list;
  }

  Vue.createApp({
    data: function () {
      return {
        release: D.release,
        versions: D.versions,
        nav: NAV,
        activeSection: 'quick-reference',
        sidebarOpen: false,
        showBackToTop: false,

        search: '',
        copiedKey: '',

        /* 'loading', 'ready' or 'error' */
        engineState: 'loading',
        engineError: '',
        /* 'loading', 'ready' or 'error' */
        wasmState: 'loading',
        wasmError: '',

        quickOpen: true,
        cheat: {
          serve: 'npm run serve',
          serveUrl: 'http://localhost:8080/app/public/developer-guide/',
          test: 'npm test',
          appBuild: 'npm run app:install && npm run app:build',
          guideBuild: 'npm run guide:build',
          wasmBuild: 'npm run build:wasm',
          importEngine: "import { checkDigit, verifyCheckDigit, checkCharacterPair } from './js/gs1-check.js';",
          importKeys: "import { verifyKey, completeKey, splitKey } from './js/gs1-keys.js';",
          callDigit: "checkDigit('37610425002123456'); // '9'",
          callKey: "verifyKey('GRAI', '4012345000016AB-12/x'); // true",
          callWasm: "import * as gs1 from './wasm/gs1-check-wasm.js';\nawait gs1.init();\ngs1.checkCharacterPair('1987654Ad4X4bL5ttr2310c'); // '2K'",
        },
        limits: [
          { name: 'Standard check digit input', value: '1 digit or more', note: 'Any length. Pass { format } to require a row of Table 7-8.' },
          { name: 'format', value: 'GTIN-8, GTIN-12, GTIN-13, GTIN-14, 17 digits, 18 digits', note: 'Data lengths 7, 11, 12, 13, 16 and 17 digits.' },
          { name: 'Price/weight field', value: 'Exactly 4 or 5 digits', note: 'Any other length throws BAD_LENGTH.' },
          { name: 'Check character pair input', value: '1 to 23 characters', note: 'One prime weight exists for each position; 23 + 2 = the 25-character maximum of GMN and HIDRI.' },
          { name: 'Check value modulus', value: '1021', note: 'Check value 0 to 1020, split into two base-32 characters.' },
          { name: 'WebAssembly input buffer', value: '4096 bytes', note: 'input_capacity(). The wrapper throws BAD_LENGTH above it.' },
          { name: 'WebAssembly error encoding', value: '−(code + 8 × position)', note: 'Codes 1 EMPTY, 2 NOT_NUMERIC, 3 BAD_LENGTH, 4 INVALID_CHARACTER.' },
          { name: 'Positions in errors and splitKey', value: 'Zero-based', note: 'Positions in explain traces are one-based, to match the tables in section 7.9.' },
        ],
        patterns: [
          { name: 'Single digit guard', source: '/^[0-9]$/', where: 'weightedProduct in js/gs1-check.js and wasm/gs1-check-wasm.js', detail: 'Anchored at both ends; one character from the class 0 to 9 (U+0030 to U+0039). Accepts the digit argument when it is given as a string. No capture groups.', why: 'Section 7.9.2 defines weighted products for the ten digits only.' },
          { name: 'Tidy, numeric input', source: '/[\\s()\\u002D\\u2010-\\u2015]/g', where: 'tidy in app/src/compute.js', detail: 'Global. Removes white space (\\s), the brackets ( and ), the hyphen-minus U+002D and the typographic hyphens and dashes U+2010 to U+2015. No capture groups.', why: 'People paste element strings such as (01) 0 6291041 50021 3. Used only when the user presses the tidy button; the engine itself never strips anything.' },
          { name: 'Tidy, alphanumeric input', source: '/\\s/g', where: 'tidy in app/src/compute.js', detail: 'Global. Removes white space only.', why: 'Brackets and the hyphen are valid characters in a GMN or HIDRI, so they must be kept.' },
          { name: 'Digit test', source: 'charCodeAt(i) < 48 || > 57', where: 'requireDigits, requireDigitsAt', detail: 'Not a regular expression. A loop over UTF-16 code units, so the position of the first offender can be reported. 48 is "0" and 57 is "9".', why: 'Rejects full-width and other Unicode digits, which /\\d/u would accept in some engines.' },
          { name: 'GS1 AI encodable character set', source: 'AI_ENCODABLE_CHARACTERS.indexOf(c)', where: 'requireAiEncodable, requireAi82At, explainCheckCharacterPair', detail: 'Not a regular expression. The 82 characters in Table 7-18 order: ! " % & \' ( ) * + , - . / 0 to 9 : ; < = > ? A to Z _ a to z. The index of a character is its assigned value, 0 to 81.', why: 'One string serves as both the validity test and the value lookup, so the two cannot disagree.' },
          { name: 'Check characters', source: "'23456789ABCDEFGHJKLMNPQRSTUVWXYZ'", where: 'CHECK_CHARACTERS', detail: '32 characters; the index is the value, 0 to 31. The digits 0 and 1 and the letters I and O are absent.', why: 'Table 7-19. The four omitted characters are easily confused when read or keyed.' },
        ],

        inspectorTable: 'weighted',
        inspectorFilter: '',
        inspectorLimit: 50,

        recipeTabs: [
          { id: 'browser', label: 'Browser page', file: 'browser.html' },
          { id: 'worker', label: 'Web Worker', file: 'worker.js' },
          { id: 'server', label: 'Node HTTP service', file: 'server.mjs' },
          { id: 'wasm', label: 'WebAssembly wrapper', file: 'wasm-wrapper.mjs' },
          { id: 'raw', label: 'WebAssembly by hand', file: 'wasm-by-hand.mjs' },
        ],
        activeRecipe: 'browser',
        recipes: D.recipes,

        footprint: [
          { file: 'js/gs1-check.js', category: 'Mandatory', when: 'Always. Every calculation, table and error class is here.' },
          { file: 'js/gs1-keys.js', category: 'Optional', when: 'Needed only for verifyKey, keyCheck, completeKey and splitKey. Omit it if you call checkDigit and checkCharacterPair yourself.' },
          { file: 'wasm/gs1-check.wasm', category: 'Optional', when: 'Needed only by hosts that want WebAssembly. Results are identical to the engine.' },
          { file: 'wasm/gs1-check-wasm.js', category: 'Optional', when: 'JavaScript wrapper for the module. It imports js/gs1-check.js for the error class.' },
          { file: 'vectors/test-vectors.json', category: 'Optional', when: 'Ship it with your tests, not with your application.' },
          { file: 'app/, guide/, wasm/src/, wasm/demo/, docs/', category: 'Excluded', when: 'Calculator interface, this guide, Rust source, demo page and notes. Nothing at run time reads them.' },
        ],

        inputsTable: [
          { control: 'What do you want to check?', selector: 'select#preset', type: 'One of 17 preset ids', validation: 'Options come from CALCULATION_PRESETS and KEY_PRESETS; no free text.', notes: 'Changing it clears the value and the serial component.' },
          { control: 'Mode', selector: 'input[name="mode"]', type: "'calculate' or 'verify'", validation: 'Radio group.', notes: 'Calculate takes the data without the check; verify takes the complete value.' },
          { control: 'Value', selector: 'input#value', type: 'String', validation: 'Validated on every keystroke by evaluate(); nothing is stripped.', notes: 'inputmode is numeric except for check character pairs. autocomplete, autocapitalize, autocorrect and spellcheck are off.' },
          { control: 'Serial component', selector: 'input#serial', type: 'String', validation: 'Length and character set from the key definition.', notes: 'Shown only in calculate mode for GRAI, GDTI and GCN.' },
          { control: 'Remove spaces, brackets and hyphens', selector: 'button (emits tidy)', type: 'Action', validation: 'Shown only when tidy() would change the value.', notes: 'The single place where input is altered, and only on request.' },
          { control: 'Load the example from the specification', selector: 'button (emits example)', type: 'Action', validation: 'Shown for the four section 7.9 presets.', notes: 'Loads the worked example of Table 7-9, 7-15, 7-17 or Figure 7-15.' },
          { control: 'Calculate with', selector: 'input[name="backend"]', type: "'js', 'wasm' or 'both'", validation: 'Radio group.', notes: 'The WebAssembly module is fetched the first time wasm or both is chosen. On failure the choice returns to js.' },
        ],

        errorCodes: [
          { code: 'NOT_A_STRING', wasm: '', meaning: 'The argument is not a string.', position: 'null', appText: 'Enter a value.' },
          { code: 'EMPTY', wasm: '1', meaning: 'The string is empty.', position: 'null', appText: 'Enter a value.' },
          { code: 'NOT_NUMERIC', wasm: '2', meaning: 'A numeric input contains something other than the digits 0 to 9.', position: 'Index of the first offender', appText: 'Only the digits 0 to 9 are allowed here. Character n is not a digit.' },
          { code: 'BAD_LENGTH', wasm: '3', meaning: 'Wrong length for the calculation, format or key.', position: 'null', appText: 'This value has the wrong length.' },
          { code: 'INVALID_CHARACTER', wasm: '4', meaning: 'A character is outside the GS1 AI encodable character set.', position: 'Index of the first offender', appText: 'Character n is not in the GS1 AI encodable character set.' },
          { code: 'UNKNOWN_FORMAT', wasm: '', meaning: 'The format, key name or weighting factor name is not recognised.', position: 'null', appText: 'Unknown format.' },
        ],

        keyFamily: 'All',

        fixtures: fixturesFrom(D.vectors),
        vectorResults: {},
        vectorSummary: null,

        pgPreset: 'standard',
        pgMode: 'calculate',
        pgInput: '37610425002123456',
        pgSerial: '',
        demos: PLAYGROUND_DEMOS,

        factorName: '2-',
        factorDigit: 7,

        rawExport: 'check_digit',
        rawInput: '12a4',
        rawExports: ['check_digit', 'price_weight_check_digit_4', 'price_weight_check_digit_5', 'check_value', 'check_character_pair'],

        methodCategory: 'All',
        methodFilter: '',
        openMethods: {},

        stateTable: [
          { name: 'preset', kind: 'data', owner: 'App', initial: "'standard'", role: 'Id of the chosen calculation or key. Bound to select#preset through v-model:preset.' },
          { name: 'mode', kind: 'data', owner: 'App', initial: "'calculate'", role: 'Calculate or verify.' },
          { name: 'input', kind: 'data', owner: 'App', initial: "''", role: 'The value exactly as typed.' },
          { name: 'serial', kind: 'data', owner: 'App', initial: "''", role: 'Serial component for GRAI, GDTI and GCN in calculate mode.' },
          { name: 'backend', kind: 'data', owner: 'App', initial: "'js'", role: "'js', 'wasm' or 'both'." },
          { name: 'wasmState', kind: 'data', owner: 'App', initial: "'idle'", role: "'idle', 'loading', 'ready' or 'failed'. Drives the status text in BackendSwitch." },
          { name: 'wasmError', kind: 'data', owner: 'App', initial: "''", role: 'Message of the load failure, shown next to the switch.' },
          { name: 'request', kind: 'computed', owner: 'App', initial: '', role: '{ preset, mode, input, serial }: the one object evaluate() needs.' },
          { name: 'activeBackend', kind: 'computed', owner: 'App', initial: '', role: 'wasmBackend when backend is wasm and the module is ready; otherwise jsBackend, so there is always an answer.' },
          { name: 'evaluation', kind: 'computed', owner: 'App', initial: '', role: 'null for empty input, otherwise evaluate(request, activeBackend). Every other output derives from it.' },
          { name: 'result', kind: 'computed', owner: 'App', initial: '', role: 'evaluation when ok, else null. Passed to ResultPanel and ExplainAccordion.' },
          { name: 'errorText', kind: 'computed', owner: 'App', initial: '', role: 'messages.errors[code](position) when evaluation failed.' },
          { name: 'comparison', kind: 'computed', owner: 'App', initial: '', role: 'In both mode: the request re-run through wasmBackend and compared with result.check.' },
          { name: 'backend', kind: 'watch', owner: 'App', initial: '', role: 'Calls loadWasm() the first time the value leaves js.' },
          { name: 'preset', kind: 'watch', owner: 'App', initial: '', role: 'Clears input and serial, because a value typed for one calculation rarely suits another.' },
          { name: 'currentPreset', kind: 'computed', owner: 'CalculatorForm', initial: '', role: 'presetById(preset): kind, key definition and example.' },
          { name: 'showSerial', kind: 'computed', owner: 'CalculatorForm', initial: '', role: 'True in calculate mode when the key definition has a serial component.' },
          { name: 'canTidy', kind: 'computed', owner: 'CalculatorForm', initial: '', role: 'True when tidy(input, kind) differs from input.' },
          { name: 'keyHint', kind: 'computed', owner: 'CalculatorForm', initial: '', role: 'One sentence on the structure of the chosen key, built from GS1_KEYS.' },
          { name: 'copied', kind: 'data', owner: 'ResultPanel', initial: 'false', role: 'Copy button feedback. Reset by a watcher whenever result changes.' },
          { name: 'open', kind: 'data', owner: 'ExplainAccordion', initial: 'false', role: 'Whether the explanation is open. The trace is computed only while it is.' },
          { name: 'traceData', kind: 'computed', owner: 'ExplainAccordion', initial: '', role: 'trace(result.kind, result.data): always from the JavaScript engine.' },
        ],
        cascade: [
          { stage: 'Event', detail: 'A keystroke in input#value fires input; CalculatorForm emits update:input.' },
          { stage: 'State', detail: 'v-model:input writes App.input.' },
          { stage: 'Computed', detail: 'request recomputes, then evaluation calls evaluate(request, activeBackend).' },
          { stage: 'Structure', detail: 'evaluate() validates with splitKey, keyCheck and completeKey, or the plain verify functions.' },
          { stage: 'Backend', detail: 'backend[checkDigit | priceWeightCheckDigit4 | priceWeightCheckDigit5 | checkCharacterPair](data).' },
          { stage: 'Derived', detail: 'result, errorText and comparison recompute from evaluation.' },
          { stage: 'Render', detail: 'ResultPanel patches the verdict and value; ExplainAccordion, if open, re-renders the trace.' },
        ],
        domMap: [
          { selector: 'select#preset', directive: ':value + @change', event: 'update:preset', handler: 'v-model:preset on App; watcher preset() clears input and serial' },
          { selector: 'input[name="mode"]', directive: ':checked + @change', event: 'update:mode', handler: 'v-model:mode on App' },
          { selector: 'input#value', directive: ':value + @input', event: 'update:input', handler: 'v-model:input on App; evaluation recomputes' },
          { selector: 'p#value-error', directive: 'v-if="errorText"', event: '', handler: 'App.errorText; role="alert"; linked by aria-describedby' },
          { selector: 'input#serial', directive: ':value + @input, v-if="showSerial"', event: 'update:serial', handler: 'v-model:serial on App' },
          { selector: 'Tidy button', directive: 'v-if="canTidy" @click', event: 'tidy', handler: 'App.tidyInput()' },
          { selector: 'Example button', directive: 'v-if="currentPreset.example" @click', event: 'example', handler: 'App.loadExample()' },
          { selector: 'input[name="backend"]', directive: ':checked + @change', event: 'update:modelValue', handler: 'v-model on App.backend; watcher backend() calls loadWasm()' },
          { selector: 'section.result', directive: 'v-if / v-else on result', event: '', handler: 'ResultPanel; aria-live="polite"' },
          { selector: 'Copy button', directive: '@click', event: '', handler: 'ResultPanel.copy(): navigator.clipboard.writeText(result.complete)' },
          { selector: 'details.explain', directive: ':open + @toggle', event: '', handler: 'ExplainAccordion.open; <component :is="explainer">' },
          { selector: 'a#userGuideLink', directive: ':href', event: '', handler: 'messages.userGuideUrl' },
          { selector: 'a#developerGuideLink', directive: ':href', event: '', handler: 'messages.developerGuideUrl' },
        ],
        screens: [
          { key: '01-initial', title: 'Initial state', caption: 'Standard check digit preset, calculate mode, empty value. The result panel shows its placeholder and the explanation is closed.' },
          { key: '02-standard-explained', title: 'Standard check digit, explained', caption: 'The Table 7-9 example loaded. ExplainStandard draws the multiplier grid, the sum and the subtraction from the next multiple of ten.' },
          { key: '03-verify-not-valid', title: 'Verify: wrong check digit', caption: 'An SSCC ending in 0 whose check digit should be 9. A wrong check is a result, not an error: the panel shows the verdict and the corrected value.' },
          { key: '04-validation-error', title: 'Validation error', caption: 'A space in a numeric value. The input is marked invalid, the message names the character, and the tidy button is offered.' },
          { key: '05-key-with-serial', title: 'Key with a serial component', caption: 'GRAI in calculate mode. The serial input appears, and the check digit is placed before the serial component.' },
          { key: '06-pair-both-backends', title: 'Check character pair, both backends', caption: 'Figure 7-15 through JavaScript and WebAssembly together, with the comparison notice and the value, weight and product grid.' },
          { key: '07-price-weight-explained', title: 'Five-digit price field, explained', caption: 'Table 7-17 with the four weighting factor tables and the reverse lookup in the 5- table.' },
        ],

        algorithmMatrix: [
          { section: '7.9.1', name: 'Standard check digit', input: 'Digits, any length', weights: '3, 1, 3, 1 … from the rightmost data digit', reduce: '(10 − (sum mod 10)) mod 10', output: 'One digit', fn: 'checkDigit' },
          { section: '7.9.3', name: 'Four-digit price/weight field', input: 'Exactly 4 digits', weights: 'Factors 2-, 2-, 3, 5- by position (Table 7-14)', reduce: '(sum × 3) mod 10', output: 'One digit', fn: 'priceWeightCheckDigit4' },
          { section: '7.9.4', name: 'Five-digit price/weight field', input: 'Exactly 5 digits', weights: 'Factors 5+, 2-, 5-, 5+, 2- by position (Table 7-16)', reduce: 'd = (10 − (sum mod 10)) mod 10, then the digit whose 5- weighted product is d', output: 'One digit', fn: 'priceWeightCheckDigit5' },
          { section: '7.9.5', name: 'Check character pair', input: '1 to 23 characters of the 82-character set', weights: 'Primes 2, 3, 5 … 83 from the rightmost character', reduce: 'Ck = sum mod 1021; C1 = floor(Ck ÷ 32); C2 = Ck mod 32', output: 'Two of the 32 check characters', fn: 'checkCharacterPair' },
        ],

        labInput: '376104250021234569',

        troubleshooting: [
          { symptom: 'Failed to fetch dynamically imported module, or a CORS error naming a file: URL', cause: 'The page was opened from the file system. Browsers do not load ES modules or WebAssembly from file: URLs.', fix: 'Serve the folder over HTTP: run npm run serve in the project root, or use any static web server.' },
          { symptom: 'TypeError: Incorrect response MIME type. Expected application/wasm', cause: 'Something called WebAssembly.instantiateStreaming on a response the server labelled with another type.', fix: 'The wrapper already falls back to instantiate(arrayBuffer). In your own loader do the same, or on Apache add AddType application/wasm .wasm to .htaccess.' },
          { symptom: 'Error: gs1-check-wasm: call and await init() first', cause: 'A wrapper function ran before init() resolved.', fix: 'Await init() once at start-up and enable the controls afterwards. isReady() reports the state.' },
          { symptom: 'Gs1CheckError NOT_A_STRING', cause: 'A number was passed. Numbers lose leading zeros, and 18-digit keys exceed Number.MAX_SAFE_INTEGER.', fix: 'Keep identifiers as strings from the point of entry. Never parse them.' },
          { symptom: 'Gs1CheckError NOT_NUMERIC at a position holding a space, bracket or hyphen', cause: 'A formatted value such as (01) 0 6291041 50021 3 was passed. The engine never strips characters.', fix: 'Clean the value first; tidy() in app/src/compute.js shows how. Remove Application Identifiers as well.' },
          { symptom: 'A GRAI read from AI (8003) fails with BAD_LENGTH or a wrong check', cause: 'AI (8003) puts a zero in front of the GRAI. That zero is not part of the key.', fix: 'Remove the leading zero before calling the GRAI preset.' },
          { symptom: 'Your own implementation gives a different standard check digit', cause: 'The multipliers were applied from the left. They alternate from the right, so the digit next to the check digit always takes 3.', fix: 'Compare with explainCheckDigit(), and run the standardCheckDigit vectors of odd and even length.' },
          { symptom: 'Your own implementation returns 10', cause: 'The sum was already a multiple of ten.', fix: 'The check digit is then 0. See the derived vectors 1234567 and 0000000.' },
          { symptom: 'Check character pair differs after a value was upper-cased', cause: 'Upper and lower case letters have different assigned values in Table 7-18.', fix: 'Never change the case of a GMN or HIDRI.' },
          { symptom: 'CI fails at "Committed gs1-check.wasm matches a fresh build"', cause: 'wasm/src/lib.rs changed without rebuilding the module.', fix: 'Run npm run build:wasm and commit wasm/gs1-check.wasm.' },
          { symptom: 'CI fails at "Developer guide is up to date"', cause: 'An engine file, a recipe or a guide source changed without regenerating the guide.', fix: 'Run npm run guide:build and commit app/public/developer-guide/.' },
          { symptom: 'The guide or the calculator shows old content after a deployment', cause: 'The guide service worker serves its cache first. The cache name is a hash of the guide files, so a new build replaces it on the next visit, after the old tabs close.', fix: 'Reload once more, or clear site data. If the hash did not change, the new files were not uploaded.' },
          { symptom: 'The calculator shows no GS1 logo, or its text is in Verdana', cause: 'The logo and the stylesheet https://ref.gs1.org/styles/base.css are served by ref.gs1.org. Offline, or where that host is blocked, neither loads; the GS1 typeface itself is licensed for ref.gs1.org only.', fix: 'Nothing is broken: styles/gs1-base-fallback.css supplies the same colours and layout, and the site name stands in for the logo.' },
        ],
      };
    },

    computed: {
      flatNav: function () {
        var list = [];
        this.nav.forEach(function (g) { g.items.forEach(function (i) { list.push({ id: i.id, title: i.title, group: g.group, keywords: i.keywords }); }); });
        return list;
      },

      /* ---------- search ---------- */
      searchIndex: function () {
        var index = this.flatNav.map(function (i) { return { id: i.id, title: i.title, badge: 'Section', text: i.group + ' ' + i.keywords }; });
        D.methods.forEach(function (m) { index.push({ id: 'methods-index', method: m.id, title: m.name + '()', badge: m.category, text: m.file + ' ' + m.summary + ' ' + m.signature }); });
        this.errorCodes.forEach(function (e) { index.push({ id: 'error-codes', title: e.code, badge: 'Error code', text: e.meaning }); });
        this.troubleshooting.forEach(function (t) { index.push({ id: 'troubleshooting-matrix', title: t.symptom, badge: 'Troubleshooting', text: t.cause + ' ' + t.fix }); });
        this.fixtures.forEach(function (f) { index.push({ id: 'test-vectors', title: (f.key || f.group) + ' ' + f.input, badge: 'Test vector', text: f.expected + ' ' + f.reference + ' ' + f.origin }); });
        Object.keys(D.keys).forEach(function (k) { index.push({ id: 'scheme-directory', title: k + ': ' + D.keys[k].title, badge: 'Key', text: 'AI ' + D.keys[k].ais.join(' ') + ' section ' + D.keys[k].section }); });
        this.patterns.forEach(function (p) { index.push({ id: 'regex-table', title: p.name, badge: 'Pattern', text: p.source + ' ' + p.detail }); });
        return index;
      },
      searchTokens: function () {
        return this.search.toLowerCase().split(/\s+/).filter(Boolean);
      },
      searchResults: function () {
        var tokens = this.searchTokens;
        if (!tokens.length) return [];
        return this.searchIndex.filter(function (e) {
          var hay = (e.title + ' ' + e.badge + ' ' + e.text).toLowerCase();
          return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
        }).slice(0, 40);
      },

      /* ---------- table inspector ---------- */
      inspectorTables: function () {
        var T = D.tables;
        var chars = T.aiEncodableCharacters;
        var tables = [];
        tables.push({
          id: 'weighted', label: 'Weighted products (Tables 7-10 to 7-13)', columns: ['Digit', '2-', '3', '5+', '5-'],
          rows: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (d) { return [d, T.weightedProducts['2-'][d], T.weightedProducts['3'][d], T.weightedProducts['5+'][d], T.weightedProducts['5-'][d]]; }),
        });
        tables.push({
          id: 'factors', label: 'Assigned weighting factors (Tables 7-14 and 7-16)', columns: ['Field', 'Position', 'Weighting factor'],
          rows: T.priceWeightFactors4.map(function (f, i) { return ['Four-digit', i + 1, f]; }).concat(T.priceWeightFactors5.map(function (f, i) { return ['Five-digit', i + 1, f]; })),
        });
        tables.push({
          id: 'chars', label: 'GS1 AI encodable characters and assigned values (Table 7-18)', columns: ['Assigned value', 'Character', 'Code point'],
          rows: chars.split('').map(function (c, i) { return [i, c, 'U+' + ('0000' + c.charCodeAt(0).toString(16).toUpperCase()).slice(-4)]; }),
        });
        tables.push({
          id: 'checkchars', label: 'Check characters (Table 7-19)', columns: ['Value', 'Check character'],
          rows: T.checkCharacters.split('').map(function (c, i) { return [i, c]; }),
        });
        tables.push({
          id: 'primes', label: 'Prime weights (section 7.9.5)', columns: ['Position from the right', 'Prime weight'],
          rows: T.primeWeights.map(function (p, i) { return [i + 1, p]; }),
        });
        tables.push({
          id: 'formats', label: 'Check digit formats (Table 7-8)', columns: ['format', 'Data digits', 'Total digits'],
          rows: Object.keys(T.checkDigitFormats).map(function (f) { return [f, T.checkDigitFormats[f], T.checkDigitFormats[f] + 1]; }),
        });
        tables.push({
          id: 'keys', label: 'Key definitions (GS1_KEYS)', columns: ['Key', 'Title', 'AIs', 'Section', 'Check', 'Data length', 'Maximum length', 'Serial component'],
          rows: Object.keys(D.keys).map(function (k) {
            var d = D.keys[k];
            return [k, d.title, d.ais.join(', '), d.section, d.check, d.dataLength === undefined ? '' : d.dataLength, d.maxLength === undefined ? '' : d.maxLength, d.serial ? 'up to ' + d.serial.maxLength + ', ' + d.serial.characters : ''];
          }),
        });
        tables.push({
          id: 'vectors', label: 'Test vectors (vectors/test-vectors.json)', columns: ['Group', 'Origin', 'Reference', 'Input', 'Expected check'],
          rows: this.fixtures.map(function (f) { return [f.key ? 'keys / ' + f.key : f.group, f.origin, f.reference, f.input + (f.serial ? ' + serial ' + f.serial : ''), f.expected]; }),
        });
        return tables;
      },
      inspectorCurrent: function () {
        var id = this.inspectorTable;
        return this.inspectorTables.filter(function (t) { return t.id === id; })[0];
      },
      inspectorMatches: function () {
        var tokens = this.inspectorFilter.toLowerCase().split(/\s+/).filter(Boolean);
        if (!tokens.length) return this.inspectorCurrent.rows;
        return this.inspectorCurrent.rows.filter(function (row) {
          var hay = row.join(' ').toLowerCase();
          return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
        });
      },
      inspectorVisible: function () {
        return this.inspectorMatches.slice(0, this.inspectorLimit);
      },

      /* ---------- project tree ---------- */
      treeText: function () {
        var width = D.inventory.reduce(function (w, f) { return Math.max(w, f.path.length); }, 0);
        return '/\n' + D.inventory.map(function (f) {
          var size = f.bytes < 1024 ? f.bytes + ' B' : (f.bytes / 1024).toFixed(1) + ' KB';
          var lines = f.lines === null ? 'binary' : f.lines + ' lines';
          return '  ' + f.path + new Array(width - f.path.length + 3).join(' ') + (size + ', ' + lines);
        }).join('\n');
      },
      inventory: function () { return D.inventory; },
      footprintBytes: function () {
        function size(path) { return D.inventory.filter(function (f) { return f.path === path; })[0].bytes; }
        var engine = size('js/gs1-check.js');
        var keys = size('js/gs1-keys.js');
        var wasm = size('wasm/gs1-check.wasm') + size('wasm/gs1-check-wasm.js');
        return { engine: (engine / 1024).toFixed(1), withKeys: ((engine + keys) / 1024).toFixed(1), all: ((engine + keys + wasm) / 1024).toFixed(1) };
      },

      /* ---------- recipes ---------- */
      recipeCurrent: function () {
        var id = this.activeRecipe;
        return this.recipeTabs.filter(function (t) { return t.id === id; })[0];
      },

      /* ---------- key directory ---------- */
      keyFamilies: function () {
        var counts = { All: 0 };
        Object.keys(D.keys).forEach(function (k) { counts.All++; counts[KEY_FAMILY[k]] = (counts[KEY_FAMILY[k]] || 0) + 1; });
        return Object.keys(counts).map(function (name) { return { name: name, count: counts[name] }; });
      },
      keyRows: function () {
        var family = this.keyFamily;
        return Object.keys(D.keys).map(function (k) {
          var d = D.keys[k];
          var structure = d.check === 'pair'
            ? 'Up to ' + d.maxLength + ' characters, the last two being the pair'
            : (d.dataLength + 1) + ' digits' + (d.serial ? ', then a serial component of up to ' + d.serial.maxLength + (d.serial.characters === 'numeric' ? ' digits' : ' characters') : '');
          return {
            key: k, title: d.title, family: KEY_FAMILY[k], ais: d.ais.join(', '), section: d.section,
            check: d.check === 'pair' ? 'Check character pair (7.9.5)' : 'Check digit (7.9.1)',
            position: d.check === 'pair' ? 'Last two characters' : (d.serial ? 'Position ' + (d.dataLength + 1) + ', before the serial component' : 'Last digit'),
            structure: structure,
          };
        }).filter(function (r) { return family === 'All' || r.family === family; });
      },

      /* ---------- playground ---------- */
      pgPresets: function () {
        var list = [
          { id: 'standard', label: 'Standard check digit, any length (7.9.1)', kind: 'digit', key: '' },
          { id: 'price4', label: 'Four-digit price/weight field (7.9.3)', kind: 'price4', key: '' },
          { id: 'price5', label: 'Five-digit price/weight field (7.9.4)', kind: 'price5', key: '' },
          { id: 'pair', label: 'Check character pair (7.9.5)', kind: 'pair', key: '' },
        ];
        Object.keys(D.keys).forEach(function (k) { list.push({ id: k, label: k + ': ' + D.keys[k].title, kind: D.keys[k].check === 'digit' ? 'digit' : 'pair', key: k }); });
        return list;
      },
      pgPresetDef: function () {
        var id = this.pgPreset;
        return this.pgPresets.filter(function (p) { return p.id === id; })[0];
      },
      pgHasSerial: function () {
        var p = this.pgPresetDef;
        return this.pgMode === 'calculate' && !!p.key && !!D.keys[p.key].serial;
      },
      /** Mirrors evaluate() in app/src/compute.js, and adds the trace and both backends. */
      pgEval: function () {
        if (this.engineState !== 'ready' || this.pgInput === '') return null;
        var p = this.pgPresetDef;
        var input = this.pgInput;
        var verify = this.pgMode === 'verify';
        try {
          var data = input;
          var supplied = null;
          var serial = '';
          if (p.key) {
            if (verify) {
              var parts = K.splitKey(p.key, input);
              data = parts.data; supplied = parts.checkValue; serial = parts.serial;
            } else {
              K.keyCheck(p.key, data);
              serial = this.pgHasSerial ? this.pgSerial : '';
              K.completeKey(p.key, data, serial);
            }
          } else if (verify) {
            if (p.kind === 'digit') { G.verifyCheckDigit(input); data = input.slice(0, -1); supplied = input.slice(-1); }
            else if (p.kind === 'pair') { G.verifyCheckCharacterPair(input); data = input.slice(0, -2); supplied = input.slice(-2); }
            else {
              var n = p.kind === 'price4' ? 4 : 5;
              G.checkDigit(input);
              if (input.length !== n + 1) throw new G.Gs1CheckError('BAD_LENGTH', 'expected ' + (n + 1) + ' digits: the field followed by its check digit');
              data = input.slice(0, n); supplied = input.slice(n);
            }
          }
          var check = G[CALCULATE[p.kind]](data);
          var wasm = this.wasmState === 'ready' ? W[CALCULATE[p.kind]](data) : null;
          var raw = RAW ? this.rawCall(RAW_EXPORT[p.kind], data) : null;
          return {
            ok: true, kind: p.kind, data: data, check: check, wasm: wasm, raw: raw, supplied: supplied,
            valid: supplied === null ? null : supplied === check, serial: serial, complete: data + check + serial,
            trace: G[EXPLAIN[p.kind]](data),
          };
        } catch (e) {
          if (e && e.name === 'Gs1CheckError') return { ok: false, code: e.code, position: e.position, message: e.message };
          throw e;
        }
      },
      pgColumns: function () {
        var r = this.pgEval;
        if (!r || !r.ok) return [];
        if (r.kind === 'digit') return [['position', 'Position'], ['digit', 'Digit'], ['multiplier', 'Multiplier'], ['product', 'Product']];
        if (r.kind === 'pair') return [['position', 'Position'], ['character', 'Character'], ['value', 'Assigned value'], ['weight', 'Prime weight'], ['product', 'Product']];
        return [['position', 'Position'], ['digit', 'Digit'], ['factor', 'Weighting factor'], ['weightedProduct', 'Weighted product']];
      },
      pgPhases: function () {
        var r = this.pgEval;
        if (!r || !r.ok) return [];
        var t = r.trace;
        var terms = t.steps.map(function (s) { return s.product !== undefined ? s.product : s.weightedProduct; }).join(' + ');
        if (r.kind === 'digit') {
          return [
            { label: 'Weights', text: 'Multiply by 3 and 1 alternately, starting with 3 at the rightmost digit.' },
            { label: 'Sum', text: terms + ' = ' + t.sum },
            { label: 'Next multiple of ten', text: String(t.nearestMultipleOfTen) },
            { label: 'Check digit', text: t.nearestMultipleOfTen + ' − ' + t.sum + ' = ' + t.checkDigit },
          ];
        }
        if (r.kind === 'price4') {
          return [
            { label: 'Weighted products', text: 'Look up each digit in the table of its position: 2-, 2-, 3, 5-.' },
            { label: 'Sum', text: terms + ' = ' + t.sum },
            { label: 'Multiply by 3', text: t.sum + ' × 3 = ' + t.sumTimesThree },
            { label: 'Check digit', text: 'Units digit of ' + t.sumTimesThree + ' = ' + t.checkDigit },
          ];
        }
        if (r.kind === 'price5') {
          return [
            { label: 'Weighted products', text: 'Look up each digit in the table of its position: 5+, 2-, 5-, 5+, 2-.' },
            { label: 'Sum', text: terms + ' = ' + t.sum },
            { label: 'Subtract from the next multiple of ten', text: t.nearestMultipleOfTen + ' − ' + t.sum + ' = ' + t.difference },
            { label: 'Reverse lookup', text: 'The digit whose 5- weighted product is ' + t.difference + ' is ' + t.checkDigit },
            { label: 'Check digit', text: t.checkDigit },
          ];
        }
        return [
          { label: 'Values and weights', text: 'Assigned value from Table 7-18 × prime weight, with weight 2 at the rightmost character.' },
          { label: 'Sum', text: String(t.sum) },
          { label: 'Check value', text: t.sum + ' mod 1021 = ' + t.checkValue },
          { label: 'Split', text: 'C1 = floor(' + t.checkValue + ' ÷ 32) = ' + t.c1 + '; C2 = ' + t.checkValue + ' mod 32 = ' + t.c2 },
          { label: 'Check characters', text: 'Table 7-19: ' + t.c1 + ' is ' + t.checkCharacters[0] + ', ' + t.c2 + ' is ' + t.checkCharacters[1] },
        ];
      },
      pgSnippet: function () {
        var p = this.pgPresetDef;
        var q = function (s) { return "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"; };
        var r = this.pgEval;
        var out = r && r.ok ? ' // ' + (this.pgMode === 'verify' ? String(r.valid) : q(p.key ? r.complete : r.check)) : '';
        if (p.key) {
          if (this.pgMode === 'verify') return "import { verifyKey } from './js/gs1-keys.js';\n\nverifyKey(" + q(p.key) + ', ' + q(this.pgInput) + ');' + out;
          return "import { completeKey } from './js/gs1-keys.js';\n\ncompleteKey(" + q(p.key) + ', ' + q(this.pgInput) + (this.pgHasSerial && this.pgSerial ? ', ' + q(this.pgSerial) : '') + ');' + out;
        }
        var fn = CALCULATE[p.kind];
        if (this.pgMode === 'verify') {
          if (p.kind === 'digit') return "import { verifyCheckDigit } from './js/gs1-check.js';\n\nverifyCheckDigit(" + q(this.pgInput) + ');' + out;
          if (p.kind === 'pair') return "import { verifyCheckCharacterPair } from './js/gs1-check.js';\n\nverifyCheckCharacterPair(" + q(this.pgInput) + ');' + out;
          var n = p.kind === 'price4' ? 4 : 5;
          return "import { verifyPriceWeightCheckDigit } from './js/gs1-check.js';\n\nverifyPriceWeightCheckDigit(" + q(this.pgInput.slice(0, n)) + ', ' + q(this.pgInput.slice(n)) + ');' + out;
        }
        return 'import { ' + fn + " } from './js/gs1-check.js';\n\n" + fn + '(' + q(this.pgInput) + ');' + out;
      },

      /* ---------- weighting explorer ---------- */
      factorRow: function () { return D.tables.weightedProducts[this.factorName]; },
      factorWorking: function () {
        var d = Number(this.factorDigit);
        var f = this.factorName;
        var result = D.tables.weightedProducts[f][d];
        var lines = [];
        if (f === '2-') {
          var p = d * 2;
          lines.push(d + ' × 2 = ' + p);
          if (p >= 10) lines.push('Two digits, so units − tens: ' + (p % 10) + ' − ' + Math.floor(p / 10) + ' = ' + ((p % 10) - Math.floor(p / 10)));
          lines.push('Units digit of the result: ' + result);
        } else if (f === '3') {
          lines.push(d + ' × 3 = ' + d * 3);
          lines.push('Units digit: ' + result);
        } else if (f === '5+') {
          var q = d * 5;
          lines.push(d + ' × 5 = ' + q);
          lines.push('Units + tens: ' + (q % 10) + ' + ' + Math.floor(q / 10) + ' = ' + result);
        } else {
          var r = d * 5;
          lines.push(d + ' × 5 = ' + r);
          lines.push('Result − tens digit: ' + r + ' − ' + Math.floor(r / 10) + ' = ' + (r - Math.floor(r / 10)));
          lines.push('Units digit: ' + result);
        }
        return { lines: lines, result: result };
      },
      factorRule: function () {
        return {
          '2-': 'The digit is multiplied by 2. If the result has two digits, the tens digit is subtracted from the units digit. The units digit resulting is the weighted product. (Table 7-10)',
          '3': 'The digit is multiplied by 3. The units digit of the result is the weighted product. (Table 7-11)',
          '5+': 'The digit is multiplied by 5. The units digit and the tens digit of the result are added together. (Table 7-12)',
          '5-': 'The digit is multiplied by 5. The tens digit of the result is subtracted from the result. The units digit of this subtraction is the weighted product. (Table 7-13)',
        }[this.factorName];
      },
      factorSnippet: function () {
        return "weightedProduct('" + this.factorName + "', " + this.factorDigit + '); // ' + this.factorWorking.result;
      },
      factorUse: function () {
        var name = this.factorName;
        function positions(list) { var out = []; list.forEach(function (f, i) { if (f === name) out.push(i + 1); }); return out.length ? out.join(', ') : 'none'; }
        return { four: positions(D.tables.priceWeightFactors4), five: positions(D.tables.priceWeightFactors5) };
      },

      /* ---------- raw-call inspector ---------- */
      rawResult: function () {
        if (this.wasmState !== 'ready' || !RAW) return null;
        var value = this.rawCall(this.rawExport, this.rawInput);
        if (value === null) return { tooLong: true };
        var out = { value: value, ok: value >= 0 };
        if (value < 0) {
          var n = -value;
          out.codeNumber = n % 8; out.code = WASM_CODES[n % 8] || 'unknown'; out.position = Math.floor(n / 8);
          out.working = '−(' + (n % 8) + ' + 8 × ' + Math.floor(n / 8) + ') = ' + value;
        } else if (this.rawExport === 'check_character_pair') {
          out.pair = String.fromCharCode(value >> 8, value & 255);
          out.working = value + ' = ' + (value >> 8) + ' × 256 + ' + (value & 255) + ', the ASCII codes of "' + out.pair[0] + '" and "' + out.pair[1] + '"';
        }
        return out;
      },
      rawBytes: function () {
        return this.rawInput.split('').slice(0, 32).map(function (c) { var code = c.charCodeAt(0); return code < 128 ? ('0' + code.toString(16).toUpperCase()).slice(-2) : '??'; }).join(' ');
      },

      /* ---------- methods index ---------- */
      methodCategories: function () {
        var counts = { All: D.methods.length };
        D.methods.forEach(function (m) { counts[m.category] = (counts[m.category] || 0) + 1; });
        return Object.keys(counts).map(function (name) { return { name: name, count: counts[name] }; });
      },
      methodsShown: function () {
        var category = this.methodCategory;
        var tokens = this.methodFilter.toLowerCase().split(/\s+/).filter(Boolean);
        return D.methods.filter(function (m) {
          if (category !== 'All' && m.category !== category) return false;
          var hay = (m.name + ' ' + m.file + ' ' + m.summary).toLowerCase();
          return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
        });
      },
      methodTotal: function () { return D.methods.length; },

      /* ---------- screens ---------- */
      screensShown: function () {
        return this.screens.filter(function (s) { return !!D.screenshots[s.key]; }).map(function (s) {
          return { key: s.key, title: s.title, caption: s.caption, src: D.screenshots[s.key] };
        });
      },

      /* ---------- error detection lab ---------- */
      lab: function () {
        if (this.engineState !== 'ready') return null;
        var value = this.labInput;
        try {
          if (!G.verifyCheckDigit(value)) return { error: 'The check digit of this value is not correct. Enter a valid value first; its check digit should be ' + G.checkDigit(value.slice(0, -1)) + '.' };
        } catch (e) {
          if (e && e.name === 'Gs1CheckError') return { error: e.message };
          throw e;
        }
        var substitutions = 0;
        var substitutionsCaught = 0;
        for (var i = 0; i < value.length; i++) {
          for (var d = 0; d <= 9; d++) {
            if (String(d) === value[i]) continue;
            substitutions++;
            if (!G.verifyCheckDigit(value.slice(0, i) + d + value.slice(i + 1))) substitutionsCaught++;
          }
        }
        var swaps = [];
        for (var j = 0; j < value.length - 1; j++) {
          var a = value[j];
          var b = value[j + 1];
          if (a === b) { swaps.push({ index: j, pair: a + b, swapped: '', same: true, caught: null }); continue; }
          var swapped = value.slice(0, j) + b + a + value.slice(j + 2);
          swaps.push({ index: j, pair: a + b, swapped: swapped, same: false, caught: !G.verifyCheckDigit(swapped) });
        }
        var real = swaps.filter(function (s) { return !s.same; });
        return {
          substitutions: substitutions, substitutionsCaught: substitutionsCaught, swaps: swaps,
          swapTotal: real.length, swapCaught: real.filter(function (s) { return s.caught; }).length,
        };
      },
    },

    methods: {
      /* ---------- navigation ---------- */
      go: function (id, pulseId) {
        var target = document.getElementById(pulseId || id) || document.getElementById(id);
        if (!target) return;
        this.sidebarOpen = false;
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (history.replaceState) history.replaceState(null, '', '#' + id);
        target.classList.remove('search-highlight-pulse');
        void target.offsetWidth;
        target.classList.add('search-highlight-pulse');
      },
      openResult: function (entry) {
        var self = this;
        if (entry.method) {
          this.methodCategory = 'All';
          this.methodFilter = '';
          this.openMethods[entry.method] = true;
          this.$nextTick(function () { self.go('methods-index', entry.method); });
        } else {
          this.go(entry.id);
        }
      },
      highlight: function (text) {
        var html = escapeHtml(text);
        this.searchTokens.forEach(function (token) {
          var safe = escapeHtml(token).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          html = html.replace(new RegExp('(' + safe + ')(?![^<]*>)', 'gi'), '<mark>$1</mark>');
        });
        return html;
      },
      clearSearch: function () { this.search = ''; },
      handleScroll: function () { this.showBackToTop = window.scrollY > 350; },
      /*
       * Code samples and wide tables scroll inside their own box. A box that really does scroll is
       * made a tab stop with a name, so that keyboard users can reach it and scroll it with the arrow
       * keys. Boxes that fit are left alone, so the tab order stays short.
       */
      markScrollable: function () {
        var boxes = document.querySelectorAll('#guide-app pre, #guide-app .data-table-wrapper');
        for (var i = 0; i < boxes.length; i++) {
          var box = boxes[i];
          var scrolls = box.scrollWidth > box.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1;
          if (scrolls && !box.hasAttribute('tabindex')) {
            box.setAttribute('tabindex', '0');
            box.setAttribute('role', 'group');
            box.setAttribute('aria-label', box.tagName === 'PRE' ? 'Code sample, scrollable' : 'Table, scrollable');
            box.setAttribute('data-scroll-stop', '');
          } else if (!scrolls && box.hasAttribute('data-scroll-stop')) {
            ['tabindex', 'role', 'aria-label', 'data-scroll-stop'].forEach(function (name) { box.removeAttribute(name); });
          }
        }
      },
      scheduleMarkScrollable: function () {
        var self = this;
        clearTimeout(this.scrollableTimer);
        this.scrollableTimer = setTimeout(function () { self.markScrollable(); }, 150);
      },
      handleGlobalKeydown: function (event) {
        var tag = event.target && event.target.tagName;
        var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
        if (event.key === '/' && !typing) {
          event.preventDefault();
          this.sidebarOpen = true;
          var self = this;
          this.$nextTick(function () { self.$refs.searchBox.focus(); });
        } else if (event.key === 'Escape' && this.search) {
          this.clearSearch();
        }
      },
      backToTop: function () { window.scrollTo({ top: 0, behavior: 'smooth' }); },

      /* ---------- clipboard ---------- */
      copyOutput: function (text, key) {
        var self = this;
        function done() {
          self.copiedKey = key;
          setTimeout(function () { if (self.copiedKey === key) self.copiedKey = ''; }, 1600);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () { self.copiedKey = ''; });
        } else {
          var area = document.createElement('textarea');
          area.value = text;
          document.body.appendChild(area);
          area.select();
          try { document.execCommand('copy'); done(); } catch (e) { self.copiedKey = ''; }
          document.body.removeChild(area);
        }
      },
      copyAllCommands: function () {
        var c = this.cheat;
        this.copyOutput([c.serve, c.test, c.appBuild, c.guideBuild, c.wasmBuild, '', c.importEngine, c.callDigit, '', c.importKeys, c.callKey, '', c.callWasm].join('\n'), 'all');
      },
      copyFixtures: function () { this.copyOutput(JSON.stringify(this.fixtures, null, 2), 'fixtures'); },

      /* ---------- tabs (WAI-ARIA APG pattern) ---------- */
      onRecipeKey: function (event) {
        var ids = this.recipeTabs.map(function (t) { return t.id; });
        var i = ids.indexOf(this.activeRecipe);
        var next = i;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (i + 1) % ids.length;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (i - 1 + ids.length) % ids.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = ids.length - 1;
        else return;
        event.preventDefault();
        this.activeRecipe = ids[next];
        this.$nextTick(function () {
          var tab = document.getElementById('recipe-tab-' + ids[next]);
          if (tab) tab.focus();
        });
      },

      /* ---------- test vectors ---------- */
      runFixture: function (f, backend) {
        if (f.kind === 'key') {
          // The key presets are JavaScript only; with WebAssembly the check itself comes from the module.
          var parts = K.splitKey(f.key, f.value);
          var kind = D.keys[f.key].check === 'digit' ? 'digit' : 'pair';
          var check = backend[CALCULATE[kind]](parts.data);
          return check === f.expected && parts.checkValue === f.expected && parts.serial === f.serial ? '' : 'got ' + check;
        }
        var got = backend[CALCULATE[f.kind]](f.input);
        return got === f.expected ? '' : 'got ' + got;
      },
      runVectors: function () {
        if (this.engineState !== 'ready') return;
        var self = this;
        var results = {};
        var passed = 0;
        var total = 0;
        var started = performance.now();
        var backends = [['js', G]];
        if (this.wasmState === 'ready') backends.push(['wasm', W]);
        this.fixtures.forEach(function (f, idx) {
          var entry = {};
          backends.forEach(function (b) {
            var t0 = performance.now();
            var failure;
            try { failure = self.runFixture(f, b[1]); } catch (e) { failure = e.code || e.message; }
            entry[b[0]] = { pass: failure === '', detail: failure, ms: Math.max(0, Math.round(performance.now() - t0)) };
            total++;
            if (failure === '') passed++;
          });
          results[f.id || idx] = entry;
        });
        this.vectorResults = results;
        this.vectorSummary = { passed: passed, total: total, ms: Math.round(performance.now() - started), backends: backends.length };
      },
      loadFixture: function (f) {
        if (f.kind === 'key') { this.pgPreset = f.key; this.pgMode = 'verify'; this.pgInput = f.value; }
        else { this.pgPreset = { digit: 'standard', price4: 'price4', price5: 'price5', pair: 'pair' }[f.kind]; this.pgMode = 'calculate'; this.pgInput = f.input; }
        this.pgSerial = '';
        this.go('live-playground');
      },

      /* ---------- playground ---------- */
      loadDemo: function (d) {
        this.pgPreset = d.preset; this.pgMode = d.mode; this.pgInput = d.input; this.pgSerial = d.serial;
      },
      /** Write `text` into the module's input buffer and call one raw export. Returns null if it does not fit. */
      rawCall: function (name, text) {
        var bytes = [];
        for (var i = 0; i < text.length; i++) {
          var code = text.charCodeAt(i);
          bytes.push(code < 128 ? code : 0); // 0 is in neither alphabet, so non-ASCII input is rejected by the module
        }
        if (bytes.length > RAW.input_capacity()) return null;
        new Uint8Array(RAW.memory.buffer, RAW.input_ptr(), bytes.length).set(bytes);
        return RAW[name](bytes.length);
      },

      /* ---------- methods index ---------- */
      toggleMethod: function (id) { this.openMethods[id] = !this.openMethods[id]; },
      expandAll: function () {
        var open = {};
        D.methods.forEach(function (m) { open[m.id] = true; });
        this.openMethods = open;
      },
      collapseAll: function () { this.openMethods = {}; },

      /* ---------- engine ---------- */
      loadEngine: function () {
        var self = this;
        Promise.all([import('./js/gs1-check.js'), import('./js/gs1-keys.js'), import('./wasm/gs1-check-wasm.js')]).then(function (modules) {
          G = modules[0]; K = modules[1]; W = modules[2];
          self.engineState = 'ready';
          return fetch('./wasm/gs1-check.wasm').then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + response.status + ' for wasm/gs1-check.wasm');
            return response.arrayBuffer();
          }).then(function (bytes) {
            return Promise.all([W.init(bytes.slice(0)), WebAssembly.instantiate(bytes, {})]);
          }).then(function (loaded) {
            RAW = loaded[1].instance.exports;
            self.wasmState = 'ready';
          }).catch(function (e) {
            self.wasmState = 'error';
            self.wasmError = e.message;
          });
        }).catch(function (e) {
          self.engineState = 'error';
          self.engineError = e.message;
        });
      },
    },

    mounted: function () {
      var self = this;
      this.loadEngine();
      // Safety net: never leave the playgrounds silently "loading".
      this.engineTimer = setTimeout(function () {
        if (self.engineState === 'loading') {
          self.engineState = 'error';
          self.engineError = 'The engine modules did not load within 15 seconds.';
        }
        if (self.engineState === 'ready' && self.wasmState === 'loading') {
          self.wasmState = 'error';
          self.wasmError = 'The WebAssembly module did not load within 15 seconds.';
        }
      }, 15000);

      window.addEventListener('scroll', this.handleScroll, { passive: true });
      window.addEventListener('resize', this.scheduleMarkScrollable);
      this.scheduleMarkScrollable();
      document.addEventListener('keydown', this.handleGlobalKeydown);

      if ('IntersectionObserver' in window) {
        this.observer = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) { if (entry.isIntersecting) self.activeSection = entry.target.id; });
        }, { rootMargin: '-20% 0px -70% 0px' });
        this.flatNav.forEach(function (item) {
          var el = document.getElementById(item.id);
          if (el) self.observer.observe(el);
        });
      }

      if ('serviceWorker' in navigator && location.protocol !== 'file:') {
        navigator.serviceWorker.register('sw.js').catch(function () { /* offline caching is optional */ });
      }

      if (location.hash) {
        var id = location.hash.slice(1);
        this.$nextTick(function () {
          var el = document.getElementById(id);
          if (el) el.scrollIntoView();
        });
      }
    },

    updated: function () { this.scheduleMarkScrollable(); },

    beforeUnmount: function () {
      clearTimeout(this.engineTimer);
      window.removeEventListener('scroll', this.handleScroll);
      window.removeEventListener('resize', this.scheduleMarkScrollable);
      clearTimeout(this.scrollableTimer);
      document.removeEventListener('keydown', this.handleGlobalKeydown);
      if (this.observer) this.observer.disconnect();
    },
  }).mount('#guide-app');
})();
