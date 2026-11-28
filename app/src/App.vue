<template>
  <header>
    <div id="corporateHead">
      <p id="headerTitle"><a href="https://ref.gs1.org/">{{ m.site }}</a></p>
      <p id="strapline">{{ m.strapline }}</p>
      <span class="doc-links">
        <a id="userGuideLink" class="doc-link" :href="m.userGuideUrl">{{ m.userGuide }}</a>
        <a id="developerGuideLink" class="doc-link" :href="m.developerGuideUrl">{{ m.developerGuide }}</a>
      </span>
    </div>
    <h1><span class="eyebrow">{{ m.eyebrow }}</span>{{ m.title }}</h1>
  </header>

  <main>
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

  <footer>
    {{ m.footer(release) }}
    <a :href="m.userGuideUrl">{{ m.userGuide }}</a>
    <a :href="m.developerGuideUrl">{{ m.developerGuide }}</a>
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
