<template>
  <a class="skip-link" href="#main">{{ m.skip }}</a>

  <header>
    <div id="corporateHead">
      <a class="corp-brand" :href="m.siteUrl">
        <!-- The logo is served by ref.gs1.org. Offline, it is hidden and the site name beside it remains. -->
        <img v-if="!logoFailed" id="logo" :src="m.logoUrl" :alt="m.logoAlt" width="95" height="79" @error="logoFailed = true">
        <span id="headerTitle">{{ m.site }}</span>
      </a>
      <div class="corp-right">
        <p id="strapline">{{ m.strapline }}</p>
        <nav class="header-actions doc-links" :aria-label="m.guidesNav">
          <a id="userGuideLink" class="icon-btn" :href="m.userGuideUrl">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>
            <span>{{ m.userGuide }}</span>
          </a>
          <a id="developerGuideLink" class="icon-btn" :href="m.developerGuideUrl">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>
            <span>{{ m.developerGuide }}</span>
          </a>
        </nav>
      </div>
    </div>
    <div id="headerBlock">
      <h1 id="title">{{ m.title }}</h1>
      <p id="subtitle">{{ m.eyebrow }}</p>
    </div>
  </header>

  <main id="main" class="app-main" tabindex="-1">
    <p class="intro">{{ m.intro }} <a :href="m.specUrl">{{ m.specLink }}</a></p>

    <div class="layout">
      <CalculatorForm
        v-model:preset="preset"
        v-model:mode="mode"
        v-model:input="input"
        v-model:serial="serial"
        :error-text="errorText"
        @tidy="tidyInput"
        @example="loadExample"
      >
        <BackendSwitch v-model="backend" :wasm-state="wasmState" :wasm-error="wasmError" />
      </CalculatorForm>

      <ResultPanel :result="result" :backend-name="backendName" :comparison="comparison" />
    </div>

    <ExplainAccordion :result="result" />
  </main>

  <footer class="gs1-footer">
    <p><strong>{{ m.title }}</strong></p>
    <p>{{ m.footer(release) }}</p>
    <ul>
      <li><a :href="m.userGuideUrl">{{ m.userGuide }}</a></li>
      <li><a :href="m.developerGuideUrl">{{ m.developerGuide }}</a></li>
      <li><a :href="m.specUrl">{{ m.specLink }}</a></li>
    </ul>
  </footer>
</template>

<script>
import { messages } from './messages.js';
import { evaluate, presetById, tidy } from './compute.js';
import { GENSPECS_RELEASE } from '../../js/gs1-check.js';
import jsBackend from './backends/js.js';
import wasmBackend from './backends/wasm.js';
import CalculatorForm from './components/CalculatorForm.vue';
import BackendSwitch from './components/BackendSwitch.vue';
import ResultPanel from './components/ResultPanel.vue';
import ExplainAccordion from './components/ExplainAccordion.vue';

export default {
  name: 'App',
  components: { CalculatorForm, BackendSwitch, ResultPanel, ExplainAccordion },
  data() {
    return {
      m: messages,
      release: GENSPECS_RELEASE,
      preset: 'standard',
      mode: 'calculate',
      input: '',
      serial: '',
      /** 'js', 'wasm' or 'both' */
      backend: 'js',
      /** 'idle', 'loading', 'ready' or 'failed' */
      wasmState: 'idle',
      wasmError: '',
      logoFailed: false,
    };
  },
  computed: {
    request() {
      return { preset: this.preset, mode: this.mode, input: this.input, serial: this.serial };
    },
    wasmReady() {
      return this.wasmState === 'ready';
    },
    /** The backend whose answer is shown. Falls back to JavaScript until the wasm is ready. */
    activeBackend() {
      return this.backend === 'wasm' && this.wasmReady ? wasmBackend : jsBackend;
    },
    backendName() {
      if (this.backend === 'both' && this.wasmReady) return `${this.m.backendJs} + ${this.m.backendWasm}`;
      return this.activeBackend.id === 'wasm' ? this.m.backendWasm : this.m.backendJs;
    },
    evaluation() {
      if (this.input === '') return null;
      return evaluate(this.request, this.activeBackend);
    },
    result() {
      return this.evaluation?.ok ? this.evaluation : null;
    },
    errorText() {
      const error = this.evaluation && !this.evaluation.ok ? this.evaluation.error : null;
      if (!error) return '';
      const text = this.m.errors[error.code] ?? this.m.errors.BAD_LENGTH;
      return text(error.position);
    },
    /** In compare mode, the same request run through both backends. */
    comparison() {
      if (this.backend !== 'both' || !this.wasmReady || !this.result) return null;
      const fromWasm = evaluate(this.request, wasmBackend);
      const wasmCheck = fromWasm.ok ? fromWasm.check : `error ${fromWasm.error.code}`;
      return { match: wasmCheck === this.result.check, js: this.result.check, wasm: wasmCheck };
    },
  },
  watch: {
    backend(value) {
      if (value !== 'js') this.loadWasm();
    },
    preset() {
      // A value typed for one calculation rarely makes sense for another.
      this.input = '';
      this.serial = '';
    },
  },
  methods: {
    async loadWasm() {
      if (this.wasmState === 'ready' || this.wasmState === 'loading') return;
      this.wasmState = 'loading';
      try {
        await wasmBackend.init();
        this.wasmState = 'ready';
      } catch (e) {
        this.wasmError = e.message;
        this.wasmState = 'failed';
        this.backend = 'js';
      }
    },
    tidyInput() {
      this.input = tidy(this.input, presetById(this.preset).kind);
    },
    loadExample() {
      const example = presetById(this.preset).example;
      this.serial = '';
      this.input = this.mode === 'verify' ? example.data + example.check : example.data;
    },
  },
};
</script>
