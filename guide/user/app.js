/*
 * User guide application. Vue 3 global build, Options API only.
 * Assembled into app/public/user_guide.html by guide/build.mjs.
 */
(function () {
  'use strict';

  var D = window.GUIDE_DATA;
  var G = null; // developer-guide/js/gs1-check.js
  var K = null; // developer-guide/js/gs1-keys.js

  /* Top-level sections, in page order. `items` are sub-sections shown indented in the sidebar. */
  var FEATURES = [
    {
      id: 'feature-verify', title: 'Verify a complete value',
      what: 'Verify mode checks a value that already has its check digit, such as a number read from a label or typed from a spreadsheet. It tells you whether the last digit is the right one.',
      steps: [
        { html: 'Choose your key in <strong>What do you want to check?</strong>' },
        { html: 'Under <strong>Mode</strong>, select <strong>Verify</strong>.' },
        { html: 'Type the whole value, check digit included, into <strong>Complete number including the check digit</strong>.', shot: '06_verify_valid' },
        { html: 'Read the <strong>Result</strong> panel. <strong>Valid</strong> means the check digit is correct.' },
        { html: 'If you see <strong>Not valid</strong>, read the message. It gives the digit you entered and the digit it should be.', shot: '07_verify_not_valid' },
      ],
      callouts: [
        { type: 'note', title: '⚠️ Note', html: '<strong>Valid</strong> means the value has probably not been mistyped. It does not mean the number has been issued to anyone, or that it identifies a real product or place. The calculator does not look anything up.' },
        { type: 'tip', title: '💡 Tip', html: 'When a value is not valid, <strong>Value with the correct check</strong> shows your value with the last digit put right. Use it only if you are sure the other digits are correct. Often the mistake is in one of them.' },
      ],
    },
    {
      id: 'feature-explain', title: 'See how the answer was worked out',
      what: 'The calculator can show its working, laid out like the worked examples in the GS1 General Specifications. This is useful for teaching, for checking a calculation done by hand, and for settling disagreements.',
      steps: [
        { html: 'Enter a value so that the <strong>Result</strong> panel shows an answer.' },
        { html: 'Select <strong>Explain this calculation</strong> below the form.', shot: '08_explain' },
        { html: 'Read the steps from top to bottom. The last line gives the check digit.' },
        { html: 'Change your value. The explanation redraws as you type.' },
      ],
      callouts: [
        { type: 'tip', title: '💡 Tip', html: 'For a standard check digit, look at the <strong>Multiply by</strong> row. The digit next to the check digit is always multiplied by 3, and the multipliers alternate 3, 1, 3, 1 from there towards the left.' },
        { type: 'note', title: '⚠️ Note', html: 'The link at the top of the explanation names the section and tables of the specification that the steps follow.' },
      ],
    },
    {
      id: 'feature-keys', title: 'Choose a GS1 key, with or without a serial component',
      what: 'A GS1 identification key is a number that identifies something: a product (GTIN), a pallet (SSCC), a place (GLN) and so on. The list under GS1 identification keys knows how long each key is and where its check digit sits, so you do not have to.',
      steps: [
        { html: 'Open <strong>What do you want to check?</strong> and look under <strong>GS1 identification keys</strong>.' },
        { html: 'Choose your key. A hint under the list describes its length.' },
        { html: 'For <strong>GRAI</strong>, <strong>GDTI</strong> or <strong>GCN</strong> in Calculate mode, type the first twelve digits into <strong>Digits without the check digit</strong>.' },
        { html: 'If your key has a serial part, type it into the serial component box below.', shot: '09_serial' },
        { html: 'Read the <strong>Complete value</strong>. The check digit is highlighted, before the serial part.' },
      ],
      callouts: [
        { type: 'note', title: '⚠️ Note', html: 'Type the key on its own. Leave out the Application Identifier, the number in brackets that comes before a key in a barcode, such as (01) or (00).' },
        { type: 'remember', title: '📌 Remember', html: 'A GRAI in a barcode has a zero in front of it, after (8003). That zero is not part of the GRAI. Leave it out.' },
        { type: 'tip', title: '💡 Tip', html: 'Three keys are not in the list because they have no check digit at all: GIAI, GINC and CPID.' },
      ],
    },
    {
      id: 'feature-price', title: 'Price and weight fields',
      what: 'Some items sold by weight, such as cheese cut in a shop, carry their price or weight inside the barcode number. That four-digit or five-digit field can have a check digit of its own, worked out in a different way from the ordinary one.',
      steps: [
        { html: 'In <strong>What do you want to check?</strong>, choose <strong>Four-digit price/weight field (7.9.3)</strong> or <strong>Five-digit price/weight field (7.9.4)</strong>.' },
        { html: 'Type the four or five digits of the field.', shot: '10_price_weight' },
        { html: 'Read the <strong>Check digit</strong> in the <strong>Result</strong> panel.' },
      ],
      callouts: [
        { type: 'note', title: '⚠️ Note', html: 'This is not the check digit at the end of the barcode number. It checks only the price or weight field. Elsewhere in the specification it is called the price verifier digit or measure verifier digit.' },
        { type: 'tip', title: '💡 Tip', html: 'In <strong>Verify</strong> mode, type the field followed by its check digit: five digits for a four-digit field, six for a five-digit field.' },
      ],
    },
    {
      id: 'feature-pair', title: 'Check character pairs (GMN and HIDRI)',
      what: 'Two keys can contain letters and symbols as well as digits: the Global Model Number (GMN) and the HIDRI. They end with two check characters, not one check digit.',
      steps: [
        { html: 'Choose <strong>GMN</strong> or <strong>HIDRI</strong> in <strong>What do you want to check?</strong>' },
        { html: 'Select <strong>Calculate</strong> to get the pair, or <strong>Verify</strong> to check a complete key.' },
        { html: 'Type the value exactly as written, keeping capital and small letters as they are.', shot: '11_check_character_pair' },
        { html: 'Read the <strong>Check character pair</strong> in the <strong>Result</strong> panel.' },
      ],
      callouts: [
        { type: 'remember', title: '📌 Remember', html: 'Capital and small letters are different characters here. Changing <code>d</code> to <code>D</code> changes the check characters.' },
        { type: 'note', title: '⚠️ Note', html: 'Only 82 characters are allowed: the digits, the letters A to Z and a to z, and <code>! " % &amp; \' ( ) * + , - . / : ; &lt; = &gt; ? _</code>. A space is not one of them. The whole key, with its pair, can be at most 25 characters.' },
      ],
    },
    {
      id: 'feature-backends', title: 'Calculate with JavaScript, WebAssembly or both',
      what: 'The calculator contains two separate implementations of the same rules, written in different programming languages. Running both and comparing them is a way to double-check an answer.',
      steps: [
        { html: 'Find <strong>Calculate with</strong> at the bottom of the form.' },
        { html: 'Select <strong>Both, and compare</strong>.', shot: '12_both_backends' },
        { html: 'Read the notice in the <strong>Result</strong> panel. It says whether the two agree.' },
      ],
      callouts: [
        { type: 'tip', title: '💡 Tip', html: 'For everyday use, leave this on <strong>JavaScript</strong>. The answers are the same.' },
        { type: 'note', title: '⚠️ Note', html: 'The first time you choose <strong>WebAssembly</strong> or <strong>Both, and compare</strong>, the calculator downloads one small extra file. If that fails, it tells you and carries on with JavaScript.' },
      ],
    },
  ];

  var TIPS = [
    {
      id: 'tip-tidy', title: 'Clean up a pasted value',
      html: 'Values copied from documents often contain spaces, brackets or hyphens. The calculator never removes characters on its own, because guessing could hide a real mistake. When it sees characters it could remove, it offers the button <strong>Remove spaces, brackets and hyphens</strong>. Press it once.',
      shots: ['13_error_state', '14_after_tidy'],
      note: 'For GMN and HIDRI the button removes spaces only, because brackets and hyphens are allowed characters in those keys. It never removes an Application Identifier: delete the (01) or similar yourself.',
    },
    {
      id: 'tip-example', title: 'Load the example from the specification',
      html: 'For the four calculations at the top of the list, the button <strong>Load the example from the specification</strong> fills in the worked example printed in the GS1 General Specifications. Use it to see what a valid input looks like, or to compare the explanation with the printed table.',
      shots: ['15_load_example'],
      note: '',
    },
    {
      id: 'tip-copy', title: 'Copy the complete value',
      html: 'The <strong>Copy</strong> button beside the complete value puts the whole value on your clipboard, check digit and serial part included. In Verify mode with a wrong check digit, it copies the corrected value.',
      shots: [],
      note: '',
    },
    {
      id: 'tip-keyboard', title: 'Use the keyboard',
      html: 'Every control works from the keyboard. The table in the <a href="#reference-keyboard">quick reference</a> lists the keys.',
      shots: [],
      note: '',
    },
    {
      id: 'tip-offline', title: 'Privacy and working offline',
      html: 'Everything is calculated inside your browser. Nothing you type is sent anywhere, and the calculator uses no cookies. Once the page is open it keeps working if your connection drops. This guide and the developer guide also work offline after you have opened them once.',
      shots: [],
      note: 'The calculator cannot be installed as an app, and it does not remember your last value. A reload returns it to its opening state.',
    },
    {
      id: 'tip-related', title: 'Go deeper',
      html: 'To use the same calculations in your own software, or to check a whole file of numbers, see the <a href="developer-guide/index.html" target="_blank" rel="noopener noreferrer">Developer guide</a>. It has ready-made code, a batch script and the full set of test values.',
      shots: [],
      note: '',
    },
  ];

  var FAQ = [
    { id: 'faq-not-digit', category: 'Input errors', q: 'Why does it say "Only the digits 0 to 9 are allowed here"?', a: 'Your value contains something that is not a digit, usually a space, a hyphen or a letter. The message tells you which character. Press <strong>Remove spaces, brackets and hyphens</strong> if it is offered, or delete the character yourself.' },
    { id: 'faq-length', category: 'Input errors', q: 'Why does it say "This value has the wrong length"?', a: 'Each key has an exact length, shown in the hint under the list. In <strong>Calculate</strong> mode, type the value without its check digit: 12 digits for a GTIN-13. In <strong>Verify</strong> mode, type all of it: 13 digits.' },
    { id: 'faq-charset', category: 'Input errors', q: 'Why does it say a character "is not in the GS1 AI encodable character set"?', a: 'A GMN, a HIDRI and most serial components may use only 82 characters. Spaces, #, @ and accented letters are not among them. The message gives the position of the first character that is not allowed.' },
    { id: 'faq-ai', category: 'Input errors', q: 'My value starts with (01). Why is it rejected?', a: 'The (01) is an Application Identifier. It says what kind of key follows, and is not part of the key. Delete it and its brackets, and enter only the key.' },
    { id: 'faq-real', category: 'Unexpected results', q: 'It says Valid. Does that mean my number is genuine?', a: 'No. It means the last digit agrees with the others, so a typing mistake is unlikely. The calculator cannot tell whether the number was ever issued or what it identifies.' },
    { id: 'faq-careful', category: 'Unexpected results', q: 'It says Not valid, but I typed it carefully. What now?', a: 'First check that you chose the right key: a 14-digit value needs <strong>GTIN-14</strong>, not <strong>GTIN-13</strong>. Then compare the digits with your source one by one. A single wrong digit is always detected, so if the verdict is Not valid, something differs.' },
    { id: 'faq-middle', category: 'Unexpected results', q: 'Why is the check digit of my GRAI in the middle?', a: 'In a GRAI, GDTI or GCN the check digit is the thirteenth digit. Any serial component comes after it and is not part of the calculation.' },
    { id: 'faq-case', category: 'Unexpected results', q: 'Why did the check characters change when I changed a letter to a capital?', a: 'In a GMN or HIDRI, capital and small letters are different characters with different values. Always type the key exactly as it is written.' },
    { id: 'faq-disagree', category: 'Unexpected results', q: 'What if JavaScript and WebAssembly disagree?', a: 'They should never disagree: both are tested against the same values. If the calculator ever reports a difference, treat neither answer as reliable and report it to the people who run the site.' },
    { id: 'faq-many', category: 'Feature discovery', q: 'Can I check many numbers at once?', a: 'Not in the calculator, which takes one value at a time. The <a href="developer-guide/index.html#headless-batch" target="_blank" rel="noopener noreferrer">Developer guide</a> has a ready-made script that checks a list.' },
    { id: 'faq-link', category: 'Feature discovery', q: 'Can I send someone a link that opens with my value filled in?', a: 'No. The value is never placed in the web address, so that nothing you type leaves your browser. Copy the complete value and send that.' },
    { id: 'faq-padded', category: 'Feature discovery', q: 'Can I check a GTIN-13 that has been padded to 14 digits with a zero?', a: 'Yes. Choose <strong>GTIN-14</strong>. A zero in front does not change the check digit.' },
    { id: 'faq-nocheck', category: 'Feature discovery', q: 'Why can I not find GIAI, GINC or CPID in the list?', a: 'Those three keys have no check digit and no check characters, so there is nothing to calculate.' },
    { id: 'faq-anylength', category: 'Feature discovery', q: 'Can I calculate a check digit for a number that is not one of the listed keys?', a: 'Yes. Choose <strong>Standard check digit, any length (7.9.1)</strong>. It applies the standard calculation to any number of digits.' },
    { id: 'faq-offline', category: 'Offline usage', q: 'Does it work without an internet connection?', a: 'Once the calculator page is open, yes: all the working happens in your browser. The one exception is the first use of <strong>WebAssembly</strong>, which downloads a small file. The calculator cannot be installed as an app. This guide can be read offline after your first visit.' },
    { id: 'faq-sent', category: 'Offline usage', q: 'Is anything I type sent to a server?', a: 'No. There is no server behind the calculator. It also sets no cookies and collects no statistics.' },
    { id: 'faq-source', category: 'Data sources', q: 'Where do the rules come from, and how do I cite them?', a: 'From the GS1 General Specifications, Release ' + D.release + ', section 7.9, "Check digit and check character calculations". The length of each key comes from its definition in section 3 of the same document. Cite the specification, not this tool.' },
    { id: 'faq-version', category: 'Data sources', q: 'How do I know which release the calculator follows?', a: 'The line at the bottom of the calculator names the release it was checked against. This guide was written for Release ' + D.release + '.' },
  ];

  var GETTING_STARTED = [
    { html: 'Open the calculator. You see a form on the left and an empty <strong>Result</strong> panel on the right.', shot: '01_landing_page', expected: 'Nothing needs installing, and there is no sign-in.' },
    { html: 'In <strong>What do you want to check?</strong>, choose <strong>GTIN-13: Global Trade Item Number (GTIN-13)</strong>.', shot: '02_choose_key', expected: 'A hint appears under the list: a GTIN-13 has 13 digits including the check digit.' },
    { html: 'Leave <strong>Mode</strong> on <strong>Calculate</strong>.', shot: '', expected: 'The box below is labelled Digits without the check digit.' },
    { html: 'Type <code>629104150021</code> into <strong>Digits without the check digit</strong>.', shot: '03_enter_digits', expected: 'The result appears as you type. There is no button to press.' },
    { html: 'Read the <strong>Result</strong> panel.', shot: '04_basic_result', expected: 'Check digit is 3. Complete value is 6291041500213, with the 3 highlighted.' },
    { html: 'Select <strong>Copy</strong> to put the complete value on your clipboard.', shot: '05_copy', expected: 'The button changes to Copied.' },
  ];

  var SECTIONS = [
    { id: 'quick-start', title: 'Quick start', items: [] },
    { id: 'purpose', title: 'What this tool does', items: [] },
    { id: 'getting-started', title: 'Getting started: your first check digit', items: [] },
    { id: 'core-features', title: 'Core features', items: FEATURES },
    { id: 'advanced', title: 'Tips for regular users', items: TIPS },
    { id: 'try-it', title: 'Try it yourself', items: [] },
    { id: 'faq', title: 'Common questions', items: [] },
    { id: 'reference', title: 'Quick reference', items: [] },
  ];

  /* Which section each screenshot belongs to, in page order, for the lightbox's previous and next. */
  var SHOT_GROUPS = {
    'getting-started': GETTING_STARTED.map(function (s) { return s.shot; }).filter(Boolean),
    'core-features': [].concat.apply([], FEATURES.map(function (f) { return f.steps.map(function (s) { return s.shot; }).filter(Boolean); })),
    advanced: [].concat.apply([], TIPS.map(function (t) { return t.shots; })),
  };

  var ERROR_TEXT = {
    EMPTY: function () { return 'Enter a value.'; },
    NOT_A_STRING: function () { return 'Enter a value.'; },
    NOT_NUMERIC: function (p) { return 'Only the digits 0 to 9 are allowed here. Character ' + (p + 1) + ' is not a digit.'; },
    INVALID_CHARACTER: function (p) { return 'Character ' + (p + 1) + ' is not in the GS1 AI encodable character set.'; },
    BAD_LENGTH: function () { return 'This value has the wrong length.'; },
    UNKNOWN_FORMAT: function () { return 'Unknown format.'; },
  };

  function escapeHtml(text) {
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function plain(html) {
    return String(html).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  }

  var app = Vue.createApp({
    data: function () {
      return {
        release: D.release,
        sections: SECTIONS,
        features: FEATURES,
        tips: TIPS,
        faq: FAQ,
        gettingStarted: GETTING_STARTED,
        activeSection: 'quick-start',
        sidebarOpen: false,
        showBackToTop: false,
        search: '',
        copiedKey: '',
        quickOpen: true,

        can: [
          'Work out the check digit that completes a GTIN, SSCC, GLN or other GS1 key.',
          'Check whether a complete key, such as 6291041500213, has the right check digit.',
          'Find where the check digit belongs in a GRAI, GDTI or GCN that has a serial component.',
          'Work out the two check characters at the end of a Global Model Number (GMN) or HIDRI.',
          'Work out the check digit of a four-digit or five-digit price or weight field.',
          'See every step of a calculation, set out like the worked examples in the specification.',
          'Run two independent implementations and confirm that they agree.',
        ],

        lightbox: null, /* { group, index } */
        lastFocus: null,

        /* 'loading', 'ready' or 'error' */
        engineState: 'loading',
        demoKey: 'GTIN-13',
        demoMode: 'calculate',
        demoInput: '629104150021',

        summary: [
          { what: 'Calculations', value: '4', detail: 'Standard check digit; four-digit and five-digit price/weight fields; check character pair.' },
          { what: 'GS1 keys in the list', value: String(Object.keys(D.keys).length), detail: Object.keys(D.keys).join(', ') + '.' },
          { what: 'Modes', value: '2', detail: 'Calculate (value without its check) and Verify (complete value).' },
          { what: 'Calculate with', value: '3', detail: 'JavaScript; WebAssembly; Both, and compare.' },
          { what: 'Longest check character input', value: '23', detail: 'Characters before the pair; 25 with it.' },
          { what: 'Specification', value: 'Release ' + D.release, detail: 'GS1 General Specifications, section 7.9.' },
        ],
        messagesTable: [
          { text: 'Only the digits 0 to 9 are allowed here. Character n is not a digit.', meaning: 'Something other than a digit is at position n.', fix: 'Remove it, or press Remove spaces, brackets and hyphens.' },
          { text: 'This value has the wrong length.', meaning: 'Too many or too few characters for the chosen key and mode.', fix: 'Read the hint under the list. In Calculate mode, leave the check digit off.' },
          { text: 'Character n is not in the GS1 AI encodable character set.', meaning: 'A character that GS1 keys cannot contain, such as a space or #.', fix: 'Remove or correct the character at position n.' },
          { text: 'Not valid. The check digit is x, but the calculation gives y.', meaning: 'The value is well formed, but its check digit does not match.', fix: 'Compare each digit with your source. Check that you chose the right key.' },
          { text: 'The WebAssembly module could not be loaded (…). Using JavaScript instead.', meaning: 'The extra file for WebAssembly did not download.', fix: 'Nothing: the JavaScript answer is the same. Reload to try again.' },
        ],
        keyboard: [
          { keys: 'Tab, Shift + Tab', does: 'Move to the next or previous control in the calculator.' },
          { keys: 'Up and down arrows, or type a letter', does: 'Change the choice in What do you want to check?' },
          { keys: 'Left and right arrows', does: 'Move between Calculate and Verify, or between the Calculate with options.' },
          { keys: 'Enter or Space on Explain this calculation', does: 'Open or close the explanation.' },
          { keys: 'Enter or Space on a button', does: 'Press Copy, Load the example, or Remove spaces, brackets and hyphens.' },
          { keys: '/ (in this guide)', does: 'Jump to the guide search box.' },
          { keys: 'Esc (in this guide)', does: 'Clear the search, or close an enlarged screenshot.' },
          { keys: 'Left and right arrows (in this guide)', does: 'Move between enlarged screenshots of the same section.' },
        ],
      };
    },

    computed: {
      flatNav: function () {
        var list = [];
        this.sections.forEach(function (s) {
          list.push({ id: s.id, title: s.title, top: true });
          s.items.forEach(function (i) { list.push({ id: i.id, title: i.title, top: false }); });
        });
        return list;
      },
      searchIndex: function () {
        var index = [];
        this.sections.forEach(function (s) { index.push({ id: s.id, title: s.title, badge: 'Section', text: '' }); });
        this.gettingStarted.forEach(function (s, i) { index.push({ id: 'gs-step-' + (i + 1), title: 'Step ' + (i + 1) + ': ' + plain(s.html), badge: 'Getting started', text: s.expected }); });
        this.features.forEach(function (f) {
          index.push({ id: f.id, title: f.title, badge: 'Feature', text: f.what + ' ' + f.steps.map(function (s) { return plain(s.html); }).join(' ') + ' ' + f.callouts.map(function (c) { return plain(c.html); }).join(' ') });
        });
        this.tips.forEach(function (t) { index.push({ id: t.id, title: t.title, badge: 'Tip', text: plain(t.html) + ' ' + t.note }); });
        this.faq.forEach(function (f) { index.push({ id: f.id, title: f.q, badge: 'Question', text: plain(f.a) }); });
        this.keyRows.forEach(function (k) { index.push({ id: 'reference-keys', title: k.key + ': ' + k.title, badge: 'Key', text: k.calculate + ' ' + k.verify + ' ' + k.serial }); });
        this.messagesTable.forEach(function (m) { index.push({ id: 'reference-messages', title: m.text, badge: 'Message', text: m.meaning + ' ' + m.fix }); });
        this.keyboard.forEach(function (k) { index.push({ id: 'reference-keyboard', title: k.keys, badge: 'Keyboard', text: k.does }); });
        return index;
      },
      searchTokens: function () { return this.search.toLowerCase().split(/\s+/).filter(Boolean); },
      searchResults: function () {
        var tokens = this.searchTokens;
        if (!tokens.length) return [];
        return this.searchIndex.filter(function (e) {
          var hay = (e.title + ' ' + e.badge + ' ' + e.text).toLowerCase();
          return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
        }).slice(0, 30);
      },
      faqCategories: function () {
        var order = [];
        var by = {};
        this.faq.forEach(function (f) {
          if (!by[f.category]) { by[f.category] = []; order.push(f.category); }
          by[f.category].push(f);
        });
        return order.map(function (name) { return { name: name, items: by[name] }; });
      },
      keyRows: function () {
        return Object.keys(D.keys).map(function (k) {
          var d = D.keys[k];
          if (d.check === 'pair') {
            return { key: k, title: d.title, check: 'Two check characters, at the end', calculate: '1 to ' + (d.maxLength - 2) + ' characters', verify: '3 to ' + d.maxLength + ' characters', serial: 'None' };
          }
          return {
            key: k, title: d.title,
            check: d.serial ? 'One check digit, at position ' + (d.dataLength + 1) : 'One check digit, at the end',
            calculate: d.dataLength + ' digits', verify: (d.dataLength + 1) + ' digits' + (d.serial ? ', then the serial component' : ''),
            serial: d.serial ? 'Optional, up to ' + d.serial.maxLength + (d.serial.characters === 'numeric' ? ' digits' : ' characters') : 'None',
          };
        });
      },
      demoKeys: function () {
        return Object.keys(D.keys).map(function (k) { return { id: k, label: k + ': ' + D.keys[k].title }; });
      },
      demoHasSerial: function () { return !!D.keys[this.demoKey].serial; },
      demoLabel: function () {
        var pair = D.keys[this.demoKey].check === 'pair';
        if (this.demoMode === 'verify') return pair ? 'Complete value including the check character pair' : 'Complete number including the check digit';
        return pair ? 'Characters without the check character pair' : 'Digits without the check digit';
      },
      demoResult: function () {
        if (this.engineState !== 'ready' || this.demoInput === '') return null;
        var pair = D.keys[this.demoKey].check === 'pair';
        try {
          if (this.demoMode === 'verify') {
            var parts = K.splitKey(this.demoKey, this.demoInput);
            var expected = K.keyCheck(this.demoKey, parts.data);
            return { ok: true, pair: pair, verify: true, valid: parts.checkValue === expected, supplied: parts.checkValue, check: expected, data: parts.data, serial: parts.serial };
          }
          return { ok: true, pair: pair, verify: false, valid: null, check: K.keyCheck(this.demoKey, this.demoInput), data: this.demoInput, serial: '' };
        } catch (e) {
          if (e && e.name === 'Gs1CheckError') return { ok: false, text: (ERROR_TEXT[e.code] || ERROR_TEXT.BAD_LENGTH)(e.position) };
          throw e;
        }
      },
      lightboxShot: function () {
        if (!this.lightbox) return null;
        return D.shots[SHOT_GROUPS[this.lightbox.group][this.lightbox.index]];
      },
      lightboxCount: function () { return this.lightbox ? SHOT_GROUPS[this.lightbox.group].length : 0; },
    },

    methods: {
      go: function (id) {
        var target = document.getElementById(id);
        if (!target) return;
        this.sidebarOpen = false;
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (history.replaceState) history.replaceState(null, '', '#' + id);
        target.classList.remove('search-highlight-pulse');
        void target.offsetWidth;
        target.classList.add('search-highlight-pulse');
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
      isActive: function (id) { return this.activeSection === id; },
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
        if (this.lightbox) {
          if (event.key === 'Escape') { event.preventDefault(); this.closeLightbox(); }
          else if (event.key === 'ArrowRight') { event.preventDefault(); this.stepLightbox(1); }
          else if (event.key === 'ArrowLeft') { event.preventDefault(); this.stepLightbox(-1); }
          else if (event.key === 'Tab') {
            // Keep focus inside the dialog.
            var focusable = this.$refs.lightbox.querySelectorAll('button');
            var first = focusable[0];
            var last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
          }
          return;
        }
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
      copyLink: function (id) {
        this.copyOutput(location.href.split('#')[0] + '#' + id, 'link-' + id);
      },

      openLightbox: function (name) {
        var groups = Object.keys(SHOT_GROUPS);
        for (var g = 0; g < groups.length; g++) {
          var index = SHOT_GROUPS[groups[g]].indexOf(name);
          if (index !== -1) {
            this.lastFocus = document.activeElement;
            this.lightbox = { group: groups[g], index: index };
            var self = this;
            this.$nextTick(function () { self.$refs.lightboxClose.focus(); });
            return;
          }
        }
      },
      closeLightbox: function () {
        this.lightbox = null;
        if (this.lastFocus && this.lastFocus.focus) this.lastFocus.focus();
      },
      stepLightbox: function (by) {
        var count = this.lightboxCount;
        this.lightbox = { group: this.lightbox.group, index: (this.lightbox.index + by + count) % count };
      },

      setDemoMode: function (mode) {
        if (mode === this.demoMode) return;
        // Carry the value across: add or remove the check so that the demo stays meaningful.
        var r = this.demoResult;
        if (r && r.ok) this.demoInput = mode === 'verify' ? r.data + r.check : r.data;
        this.demoMode = mode;
      },
      demoKeyChanged: function () {
        var example = D.vectors.keys.filter(function (v) { return v.key === this.demoKey; }, this)[0];
        this.demoInput = this.demoMode === 'verify' ? example.value : example.data;
      },

      loadEngine: function () {
        var self = this;
        Promise.all([import('./developer-guide/js/gs1-check.js'), import('./developer-guide/js/gs1-keys.js')]).then(function (modules) {
          G = modules[0]; K = modules[1];
          self.engineState = 'ready';
        }).catch(function () { self.engineState = 'error'; });
      },
    },

    mounted: function () {
      var self = this;
      this.loadEngine();
      this.engineTimer = setTimeout(function () { if (self.engineState === 'loading') self.engineState = 'error'; }, 15000);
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
        navigator.serviceWorker.register('user-guide-sw.js').catch(function () { /* offline reading is optional */ });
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
  });

  /* A screenshot with its numbered markers drawn as overlays, and their descriptions listed below. */
  app.component('annotated-shot', {
    props: { name: { type: String, required: true } },
    emits: ['open'],
    data: function () { return { shot: D.shots[this.name] }; },
    methods: {
      circleStyle: function (a) { return { left: a.xPct + '%', top: a.yPct + '%' }; },
      boxStyle: function (a) { return { left: a.box.xPct + '%', top: a.box.yPct + '%', width: a.box.wPct + '%', height: a.box.hPct + '%' }; },
      open: function () { this.$emit('open', this.name); },
    },
    template: document.getElementById('annotated-shot-template').innerHTML,
  });

  /* Previous and next links at the foot of each top-level section. */
  app.component('section-nav', {
    props: { current: { type: String, required: true } },
    emits: ['go'],
    computed: {
      index: function () { return SECTIONS.map(function (s) { return s.id; }).indexOf(this.current); },
      /* Each of these navigation regions needs its own name, or assistive technology lists eight identical ones. */
      title: function () { return SECTIONS[this.index].title; },
      previous: function () { return this.index > 0 ? SECTIONS[this.index - 1] : null; },
      next: function () { return this.index < SECTIONS.length - 1 ? SECTIONS[this.index + 1] : null; },
    },
    methods: { go: function (id) { this.$emit('go', id); } },
    template: document.getElementById('section-nav-template').innerHTML,
  });

  app.mount('#guide-app');
})();
